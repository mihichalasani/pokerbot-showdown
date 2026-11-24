import type { BotConfig } from "../bot/config";
import { configBot } from "../bot/configBot";
import { makeRng } from "../poker/rng";
import { runTournament, type Structure, type TournamentResult } from "../poker/tournament";

// Many tournaments between the same bots, seats shuffled every game so nobody is stuck in a
// bad spot. Test runs, scrimmages and the final are all a series; they differ in who plays and how many games.
// Game g always plays the same way for the same seed, so a series can be split across workers.

export interface Contender {
  name: string;
  config: BotConfig;
}

export interface Standing {
  index: number;     // position in the contenders array
  name: string;
  avgFinish: number; // 1 is best
  avgPoints: number; // POINTS per game, higher is best
  wins: number;
  games: number;
  places: number[];  // place in each game, in game order
}

/** Points by finish place (1st, 2nd, ...), 0 beyond. Top-heavy so that winning beats just surviving. */
export const POINTS = [10, 6, 4, 3, 2, 1];
/**
 * How standings are ordered. The final uses "wins". `npm run balance` showed average finish (and gentle
 * points) reward a bot that folds almost everything: it often finishes 2nd but almost never wins.
 * `npm run structure` showed antes and faster blinds don't change that. See docs/PLAN.md, open question 6.
 */
export type Scoring = "finish" | "points" | "wins";

export interface SeriesOptions {
  games: number;
  seed: string | number;
  /** Start at this game number (to split a series across workers). Default 0. */
  firstGame?: number;
  /** Keep hand logs for game 0, to play it back as the featured table. */
  featured?: boolean;
  /** How standings are ordered. Default "wins" (the final's scoring), ties broken by average finish. */
  scoring?: Scoring;
  /** Try a different stack or blind structure. Default: lib/poker/blinds.ts. */
  structure?: Structure;
  /** After each game. places[i] is contender i's place; seats[seat] is the contender in that seat. */
  onGame?: (game: number, places: number[], result: TournamentResult, seats: number[]) => void;
}

export type Featured = TournamentResult & { seats: number[] }; // seats[seat] = contender index

export interface SeriesResult {
  standings: Standing[]; // best first, by the chosen scoring
  places: number[][];    // places[contender][game], in contender order
  handsPerGame: number[];
  games: number;
  hands: number;         // total hands played
  avgHands: number;
  featured?: Featured;
}

/** Play game number g of a series. Same contenders, seed and g always give the same game. */
export function playGame(contenders: Contender[], seed: string | number, g: number, record = false, structure?: Structure): Featured {
  const seats = shuffledSeats(contenders.length, makeRng(seed, "seats", g));
  const entrants = seats.map((c) => ({ name: contenders[c].name, bot: configBot(contenders[c].config) }));
  return { ...runTournament(entrants, { ...structure, seed: `${seed}:${g}`, record }), seats };
}

export function runSeries(contenders: Contender[], opts: SeriesOptions): SeriesResult {
  const n = contenders.length;
  const first = opts.firstGame ?? 0;
  const places: number[][] = contenders.map(() => []);
  const handsPerGame: number[] = [];
  let featured: Featured | undefined;

  for (let g = first; g < first + opts.games; g++) {
    const result = playGame(contenders, opts.seed, g, opts.featured && g === 0, opts.structure);
    handsPerGame.push(result.hands);
    const byContender = new Array(n).fill(0);
    result.seats.forEach((c, seat) => { byContender[c] = result.places[seat]; places[c].push(result.places[seat]); });
    if (opts.featured && g === 0) featured = result;
    opts.onGame?.(g, byContender, result, result.seats);
  }

  const hands = handsPerGame.reduce((a, b) => a + b, 0);
  return { standings: standingsFrom(contenders, places, opts.scoring), places, handsPerGame, games: opts.games, hands, avgHands: hands / opts.games, featured };
}

/** The game whose length is closest to the median: the most typical one to show on the projector. */
export function typicalGame(handsPerGame: number[]): number {
  const median = [...handsPerGame].sort((a, b) => a - b)[Math.floor(handsPerGame.length / 2)] ?? 0;
  let best = 0;
  handsPerGame.forEach((h, g) => { if (Math.abs(h - median) < Math.abs(handsPerGame[best] - median)) best = g; });
  return best;
}

/** Rank contenders from their places in each game. Used by runSeries and to merge worker results. */
export function standingsFrom(contenders: { name: string }[], places: number[][], scoring: Scoring = "wins"): Standing[] {
  const standings = contenders.map((c, i) => {
    const games = places[i].length || 1;
    return {
      index: i,
      name: c.name,
      avgFinish: places[i].reduce((a, b) => a + b, 0) / games,
      avgPoints: places[i].reduce((a, p) => a + (POINTS[p - 1] ?? 0), 0) / games,
      wins: places[i].filter((p) => p === 1).length,
      games: places[i].length,
      places: places[i],
    };
  });
  if (scoring === "points") standings.sort((a, b) => b.avgPoints - a.avgPoints || b.wins - a.wins);
  else if (scoring === "finish") standings.sort((a, b) => a.avgFinish - b.avgFinish || b.wins - a.wins);
  else standings.sort((a, b) => b.wins - a.wins || a.avgFinish - b.avgFinish);
  return standings;
}

function shuffledSeats(n: number, rng: ReturnType<typeof makeRng>): number[] {
  const seats = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  return seats;
}
