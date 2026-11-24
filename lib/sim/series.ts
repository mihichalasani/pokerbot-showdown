import type { BotConfig } from "../bot/config";
import { configBot } from "../bot/configBot";
import { makeRng } from "../poker/rng";
import { runTournament, type Structure, type TournamentResult } from "../poker/tournament";

// Many tournaments between the same bots, seats shuffled every game so nobody is stuck in a
// bad spot. Test runs, scrimmages and the final are all a series; they differ in who plays and how many games.

export interface Contender {
  name: string;
  config: BotConfig;
}

export interface Standing {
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
  /** Keep hand logs for game 0, to play it back as the featured table. */
  featured?: boolean;
  /** How standings are ordered. Default "wins" (the final's scoring), ties broken by average finish. */
  scoring?: Scoring;
  /** Try a different stack or blind structure. Default: lib/poker/blinds.ts. */
  structure?: Structure;
  /** After each game. places[i] is contender i's place; seats[seat] is the contender in that seat. */
  onGame?: (game: number, places: number[], result: TournamentResult, seats: number[]) => void;
}

export interface SeriesResult {
  standings: Standing[]; // best first, by the chosen scoring
  games: number;
  avgHands: number;
  featured?: TournamentResult & { seats: number[] }; // seats[seat] = contender index
}

export function runSeries(contenders: Contender[], opts: SeriesOptions): SeriesResult {
  const n = contenders.length;
  const places: number[][] = contenders.map(() => []);
  let hands = 0;
  let featured: SeriesResult["featured"];

  for (let g = 0; g < opts.games; g++) {
    const seats = shuffledSeats(n, makeRng(opts.seed, "seats", g));
    const entrants = seats.map((c) => ({ name: contenders[c].name, bot: configBot(contenders[c].config) }));
    const result = runTournament(entrants, { ...opts.structure, seed: `${opts.seed}:${g}`, record: opts.featured && g === 0 });
    hands += result.hands;
    const byContender = new Array(n).fill(0);
    seats.forEach((c, seat) => { byContender[c] = result.places[seat]; places[c].push(result.places[seat]); });
    if (opts.featured && g === 0) featured = { ...result, seats };
    opts.onGame?.(g, byContender, result, seats);
  }

  const standings = contenders.map((c, i) => ({
    name: c.name,
    avgFinish: places[i].reduce((a, b) => a + b, 0) / opts.games,
    avgPoints: places[i].reduce((a, p) => a + (POINTS[p - 1] ?? 0), 0) / opts.games,
    wins: places[i].filter((p) => p === 1).length,
    games: opts.games,
    places: places[i],
  }));
  if (opts.scoring === "points") standings.sort((a, b) => b.avgPoints - a.avgPoints || b.wins - a.wins);
  else if (opts.scoring === "finish") standings.sort((a, b) => a.avgFinish - b.avgFinish || b.wins - a.wins);
  else standings.sort((a, b) => b.wins - a.wins || a.avgFinish - b.avgFinish);
  return { standings, games: opts.games, avgHands: hands / opts.games, featured };
}

function shuffledSeats(n: number, rng: ReturnType<typeof makeRng>): number[] {
  const seats = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  return seats;
}
