import type { BotConfig } from "../bot/config";
import { type HouseBot, houseBot } from "../bot/house";
import { STARTING_STACK } from "../poker/blinds";
import { addCounters, blankCounters, lineOf, type StatLine } from "../poker/stats";
import type { HandLog } from "../poker/tournament";
import { type CoachNote, coachNotes } from "./coach";
import { TEST_GAMES } from "./formats";
import { runSeries } from "./series";

// A team's test run: their bot against the house bots they pick. Runs in a Web Worker in the browser.

/** Same decks every run, so a change in results comes from a change to the bot, not luck. */
export const TEST_SEED = "test-decks";
export const YOU = "Your bot";
const WORST_HANDS = 4;

export interface TestRequest {
  config: BotConfig;
  opponents: HouseBot["id"][];
  color?: string; // the team's robot color, for replays
  games?: number;
}

/** One game from the run, kept hand by hand for replays. */
export interface SampleGame {
  names: string[];   // by seat
  colors: string[];  // by seat
  you: number;       // your seat
  place: number;
  logs: HandLog[];
  chips: number[];   // your stack at the start of each hand you played, then at the end
  worst: number[];   // indexes into logs: the hands you lost the most chips in
}

export interface TestResult {
  games: number;
  players: number;
  wins: number;
  winRate: number;
  avgFinish: number;
  placeCounts: number[]; // index 0 = times finished 1st
  stats: StatLine;
  notes: CoachNote[];
  sample: SampleGame;
}

export function runTest(req: TestRequest, onProgress?: (done: number, total: number) => void): TestResult {
  const games = req.games ?? TEST_GAMES;
  const opponents = req.opponents.map(houseBot);
  const contenders = [{ name: YOU, config: req.config }, ...opponents.map((b) => ({ name: b.name, config: b.config }))];
  const players = contenders.length;
  const counters = blankCounters();

  const series = runSeries(contenders, {
    games, seed: TEST_SEED, featured: true,
    onGame: (g, _places, result, seats) => {
      addCounters(counters, result.stats.counters(seats.indexOf(0)));
      onProgress?.(g + 1, games);
    },
  });

  const me = series.standings.find((s) => s.name === YOU)!;
  const placeCounts: number[] = new Array(players).fill(0);
  for (const p of me.places) placeCounts[p - 1]++;
  const stats = lineOf(counters);
  const winRate = me.wins / games;
  const summary = { stats, games, players, winRate, avgFinish: me.avgFinish, placeCounts };
  return { ...summary, wins: me.wins, notes: coachNotes(summary, req.config), sample: sampleGame(series.featured!, contenders.length, opponents, req.color) };
}

function sampleGame(
  f: NonNullable<ReturnType<typeof runSeries>["featured"]>, players: number, opponents: HouseBot[], color = "#ffc93c",
): SampleGame {
  const you = f.seats.indexOf(0);
  const bust = f.bustHand[you];
  const played = f.logs.slice(0, bust >= 0 ? bust + 1 : f.logs.length);
  const chips = [...played.map((l) => l.stacks[you]), f.places[you] === 1 ? STARTING_STACK * players : 0];
  const worst = played
    .map((_, i) => ({ i, delta: chips[i + 1] - chips[i] }))
    .filter((x) => x.delta < 0)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, WORST_HANDS)
    .map((x) => x.i)
    .sort((a, b) => a - b);
  return {
    names: f.seats.map((c) => (c === 0 ? YOU : opponents[c - 1].name)),
    colors: f.seats.map((c) => (c === 0 ? color : opponents[c - 1].color)),
    you, place: f.places[you], logs: f.logs, chips, worst,
  };
}
