import { addCounters, blankCounters, type Counters } from "../poker/stats";
import { mergeTally, type TagTally } from "../poker/tagTally";
import { type Contender, type Featured, type Standing, runSeries, standingsFrom } from "./series";

// A big series (scrimmage, final) split across Web Workers. Each worker plays a slice of game
// numbers; because game g always plays the same way, the merged result equals one long run.

export interface PoolJob {
  contenders: Contender[];
  seed: string;
  firstGame: number;
  games: number;
  featured: boolean;
  trackedContender?: number;
}

export interface PoolPart {
  firstGame: number;
  places: number[][]; // places[contender][game in this slice]
  handsPerGame: number[];
  featured?: Featured;
  counters?: Counters;
  tags?: TagTally; // the tracked contender's results by tag
}

export interface PoolResult {
  standings: Standing[];
  places: number[][]; // places[contender][game], all games in order
  handsPerGame: number[];
  games: number;
  avgHands: number;
  featured?: Featured;
  counters?: Counters;
  tags?: TagTally;
}

/** Split `total` games into `workers` contiguous slices. */
export function splitGames(total: number, workers: number): { firstGame: number; games: number }[] {
  const k = Math.max(1, Math.min(workers, total));
  const size = Math.ceil(total / k);
  const slices = [];
  for (let first = 0; first < total; first += size) slices.push({ firstGame: first, games: Math.min(size, total - first) });
  return slices;
}

export function runPart(job: PoolJob, onGame?: () => void): PoolPart {
  const trackedContender = job.trackedContender;
  const counters = trackedContender === undefined ? undefined : blankCounters();
  const tags: TagTally | undefined = trackedContender === undefined ? undefined : {};
  const series = runSeries(job.contenders, {
    games: job.games, seed: job.seed, firstGame: job.firstGame, featured: job.featured,
    onGame: (_game, _places, result, seats) => {
      if (counters && trackedContender !== undefined) {
        addCounters(counters, result.stats.counters(seats.indexOf(trackedContender)));
        if (tags) mergeTally(tags, result.tags[seats.indexOf(trackedContender)]);
      }
      onGame?.();
    },
  });
  return {
    firstGame: job.firstGame, places: series.places, handsPerGame: series.handsPerGame,
    featured: series.featured, counters, tags,
  };
}

export function mergeParts(contenders: Contender[], parts: PoolPart[]): PoolResult {
  const ordered = [...parts].sort((a, b) => a.firstGame - b.firstGame);
  const places = contenders.map((_, c) => ordered.flatMap((p) => p.places[c]));
  const handsPerGame = ordered.flatMap((p) => p.handsPerGame);
  const counters = parts.some((part) => part.counters) ? blankCounters() : undefined;
  if (counters) {
    for (const part of parts) {
      if (!part.counters) throw new Error("A worker did not return the requested stats");
      addCounters(counters, part.counters);
    }
  }
  const tags = parts.some((part) => part.tags) ? {} : undefined;
  if (tags) for (const part of parts) if (part.tags) mergeTally(tags, part.tags);
  const games = handsPerGame.length;
  const hands = handsPerGame.reduce((a, b) => a + b, 0);
  return {
    standings: standingsFrom(contenders, places), places, handsPerGame, games,
    avgHands: games ? hands / games : 0, featured: ordered.find((p) => p.featured)?.featured, counters, tags,
  };
}
