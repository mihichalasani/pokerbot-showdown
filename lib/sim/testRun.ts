import { isChart, type TeamConfig } from "../bot/teamConfig";
import { type HouseBot, houseBot } from "../bot/house";
import { STARTING_STACK } from "../poker/blinds";
import { lineOf, type StatLine } from "../poker/stats";
import type { HandLog } from "../poker/tournament";
import { type ChartCellStats, squareStats } from "./chartCellStats";
import { type CoachNote, coachNotes } from "./coach";
import { TEST_GAMES } from "./formats";
import { mergeParts, runPart, type PoolJob, type PoolResult } from "./pool";
import type { Featured } from "./series";
import { winRateInterval, type WinRateInterval } from "./winRate";

// A team's test run against the house bots they pick.

/** Same decks every run, so a change in results comes from a change to the bot, not luck. */
export const TEST_SEED = "test-decks";
export const YOU = "Your bot";
const WORST_HANDS = 4;
const PLAYER_CONTENDER = 0;

export interface TestRequest {
  config: TeamConfig;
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
  winRate95: WinRateInterval;
  avgFinish: number;
  placeCounts: number[]; // index 0 = times finished 1st
  stats: StatLine;
  /** Left out for chart bots: the v1 notes talk about sliders (Jerome, Dec 10). */
  notes?: CoachNote[];
  sample: SampleGame;
  /** Chart bots only: what each chart square won or lost. */
  squares?: ChartCellStats[];
}

export function testPoolJob(req: TestRequest): PoolJob {
  const opponents = req.opponents.map(houseBot);
  return {
    contenders: [{ name: YOU, config: req.config }, ...opponents.map(({ name, config }) => ({ name, config }))],
    seed: TEST_SEED, games: req.games ?? TEST_GAMES, firstGame: 0, featured: true, trackedContender: PLAYER_CONTENDER,
  };
}

export function finishTest(req: TestRequest, series: PoolResult): TestResult {
  const { counters, featured, games } = series;
  if (!counters || !featured) throw new Error("The test run is missing stats or its replay");
  const me = series.standings.find((standing) => standing.index === PLAYER_CONTENDER)!;
  const players = series.standings.length;
  const placeCounts: number[] = new Array(players).fill(0);
  for (const place of me.places) placeCounts[place - 1]++;
  const stats = lineOf(counters);
  const winRate = me.wins / games;
  const summary = { stats, games, players, winRate, avgFinish: me.avgFinish, placeCounts };
  return {
    ...summary,
    wins: me.wins,
    winRate95: winRateInterval(me.wins, games),
    notes: isChart(req.config) ? undefined : coachNotes(summary, req.config),
    squares: isChart(req.config) ? squareStats(series.tags ?? {}) : undefined,
    sample: sampleGame(featured, players, req.opponents.map(houseBot), req.color),
  };
}

export function runTest(req: TestRequest, onProgress?: (done: number, total: number) => void): TestResult {
  const job = testPoolJob(req);
  let done = 0;
  const part = runPart(job, () => onProgress?.(++done, job.games));
  return finishTest(req, mergeParts(job.contenders, [part]));
}

function sampleGame(
  f: Featured, players: number, opponents: HouseBot[], color = "#ffc93c",
): SampleGame {
  const you = f.seats.indexOf(PLAYER_CONTENDER);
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
    names: f.seats.map((c) => (c === PLAYER_CONTENDER ? YOU : opponents[c - 1].name)),
    colors: f.seats.map((c) => (c === PLAYER_CONTENDER ? color : opponents[c - 1].color)),
    you, place: f.places[you], logs: f.logs, chips, worst,
  };
}
