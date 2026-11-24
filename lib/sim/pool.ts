import { type Contender, type Featured, type Standing, runSeries, standingsFrom } from "./series";

// A big series (scrimmage, final) split across Web Workers. Each worker plays a slice of game
// numbers; because game g always plays the same way, the merged result equals one long run.

export interface PoolJob {
  contenders: Contender[];
  seed: string;
  firstGame: number;
  games: number;
  featured: boolean;
}

export interface PoolPart {
  firstGame: number;
  places: number[][]; // places[contender][game in this slice]
  handsPerGame: number[];
  featured?: Featured;
}

export interface PoolResult {
  standings: Standing[];
  places: number[][]; // places[contender][game], all games in order
  handsPerGame: number[];
  games: number;
  avgHands: number;
  featured?: Featured;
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
  const r = runSeries(job.contenders, { games: job.games, seed: job.seed, firstGame: job.firstGame, featured: job.featured, onGame });
  return { firstGame: job.firstGame, places: r.places, handsPerGame: r.handsPerGame, featured: r.featured };
}

export function mergeParts(contenders: Contender[], parts: PoolPart[]): PoolResult {
  const ordered = [...parts].sort((a, b) => a.firstGame - b.firstGame);
  const places = contenders.map((_, c) => ordered.flatMap((p) => p.places[c]));
  const handsPerGame = ordered.flatMap((p) => p.handsPerGame);
  const games = handsPerGame.length;
  const hands = handsPerGame.reduce((a, b) => a + b, 0);
  return {
    standings: standingsFrom(contenders, places), places, handsPerGame, games,
    avgHands: games ? hands / games : 0, featured: ordered.find((p) => p.featured)?.featured,
  };
}
