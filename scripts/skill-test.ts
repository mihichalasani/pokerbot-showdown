// Does following the lesson beat guessing? Each lesson chart and 200 random charts play the
// same seeded games against the four house bots. Random charts keep the starter's starting-hands
// grid and pick every chart square and the short-stack limit at random.
// Pass (Jerome, Dec 8): the lesson charts beat 95% of random charts on average, and each beats 80%.
//   npm run skill              2,000 games per chart
//   npm run skill -- --games 300
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { actionsFor, type ChartConfig, type PostflopChart, POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS, SHORT_STACK_CHOICES } from "../lib/bot/chartConfig";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { HOUSE_BOTS } from "../lib/bot/house";
import { LESSON_CHARTS } from "../lib/bot/lessonCharts";
import { makeRng, type Rng } from "../lib/poker/rng";
import { runSeries } from "../lib/sim/series";

const RANDOM_CHARTS = 200;
const DEFAULT_GAMES = 2_000;
const SEED = "skill-test";
const AVERAGE_PASS = 0.95;
const EACH_PASS = 0.8;

interface Entry { name: string; config: ChartConfig }
interface WorkerJob { entries: Entry[]; games: number }

const pick = <T>(options: readonly T[], rng: Rng): T => options[Math.floor(rng.next() * options.length)];

function randomChart(index: number): ChartConfig {
  const rng = makeRng(SEED, "random-chart", index);
  const postflop = {} as PostflopChart;
  for (const category of POSTFLOP_CATEGORIES) {
    postflop[category] = {} as PostflopChart[typeof category];
    for (const situation of POSTFLOP_SITUATIONS) postflop[category][situation] = pick(actionsFor(situation), rng);
  }
  return { ...STARTER_CHART, postflop, shortStackBB: pick(SHORT_STACK_CHOICES, rng) };
}

// 1.96 standard errors either side covers 95% of the luck in a win rate.
const Z_95 = 1.96;

/** 1 for each game the chart won, 0 otherwise, over the same seeded games as every other chart. */
function gameWins(entry: Entry, games: number): number[] {
  const contenders = [entry, ...HOUSE_BOTS.map(({ name, config }) => ({ name, config }))];
  const series = runSeries(contenders, { games, seed: SEED });
  return series.places[0].map((place) => (place === 1 ? 1 : 0));
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Margin of error (95%) of an average of per-game values. */
function marginOfError(values: number[]): number {
  const average = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  return Z_95 * Math.sqrt(variance / values.length);
}

/** Game by game difference in wins. Both charts played the same decks, so luck shared by both cancels out. */
const differences = (first: number[], second: number[]) => first.map((win, game) => win - second[game]);

/** Share of random charts this win rate beats. A tie counts as half. */
const shareBeaten = (rate: number, randomRates: number[]) =>
  randomRates.reduce((sum, other) => sum + (rate > other ? 1 : rate === other ? 0.5 : 0), 0) / randomRates.length;

const pct = (share: number) => `${Math.round(share * 100)}%`;

function gamesFromArgs(): number {
  const [option, value] = process.argv.slice(2);
  if (option === undefined) return DEFAULT_GAMES;
  const games = Number(value);
  if (option !== "--games" || !Number.isInteger(games) || games < 1) throw new Error("Usage: npm run skill -- --games <number>");
  return games;
}

async function runAll(entries: Entry[], games: number): Promise<number[][]> {
  const workers = Math.max(1, availableParallelism() - 1);
  const batches: number[][] = Array.from({ length: workers }, () => []);
  entries.forEach((_, index) => batches[index % workers].push(index));
  const wins = new Array<number[]>(entries.length);
  await Promise.all(batches.filter((batch) => batch.length).map((batch) => new Promise<void>((resolve, reject) => {
    const job: WorkerJob = { entries: batch.map((index) => entries[index]), games };
    const worker = new Worker(__filename, { workerData: job });
    worker.once("message", (results: number[][]) => {
      batch.forEach((index, position) => { wins[index] = results[position]; });
      void worker.terminate().then(() => resolve());
    });
    worker.once("error", reject);
  })));
  return wins;
}

async function main() {
  const games = gamesFromArgs();
  const randoms = Array.from({ length: RANDOM_CHARTS }, (_, index) => ({ name: `Random ${index + 1}`, config: randomChart(index) }));
  const informed = [...LESSON_CHARTS, { name: "Starter", config: STARTER_CHART }];
  const started = performance.now();
  const wins = await runAll([...informed, ...randoms], games);
  const rates = wins.map(mean);
  const randomRates = rates.slice(informed.length);
  const sorted = [...randomRates].sort((a, b) => a - b);

  console.log(`${games.toLocaleString()} games per chart vs the 4 house bots, ${RANDOM_CHARTS} random charts, ${((performance.now() - started) / 1000).toFixed(0)} s`);
  console.log(`Random charts: median ${pct(sorted[Math.floor(sorted.length / 2)])} wins, best ${pct(sorted.at(-1)!)}, 95th percentile ${pct(sorted[Math.floor(sorted.length * 0.95)])}`);
  const withMargin = (index: number) => `${(rates[index] * 100).toFixed(1)}% ± ${(marginOfError(wins[index]) * 100).toFixed(1)}`;
  const lessonShares = LESSON_CHARTS.map((chart, index) => {
    const share = shareBeaten(rates[index], randomRates);
    console.log(`  ${chart.name.padEnd(14)} wins ${withMargin(index)}, beats ${pct(share)} of random charts`);
    return share;
  });
  const starterIndex = informed.length - 1;
  console.log(`  ${"Starter".padEnd(14)} wins ${withMargin(starterIndex)}, beats ${pct(shareBeaten(rates[starterIndex], randomRates))} (not part of the pass)`);

  const bestLesson = LESSON_CHARTS.reduce((best, _, index) => (rates[index] > rates[best] ? index : best), 0);
  const gap = differences(wins[bestLesson], wins[starterIndex]);
  const gapMargin = marginOfError(gap);
  const clear = mean(gap) > gapMargin;
  console.log(`Best lesson chart (${LESSON_CHARTS[bestLesson].name}) vs starter: ${(mean(gap) * 100).toFixed(1)} ± ${(gapMargin * 100).toFixed(1)} points, ${clear ? "a clear win" : "NOT a clear win: the lesson advice may need fixing"}`);

  const average = lessonShares.reduce((sum, share) => sum + share, 0) / lessonShares.length;
  const worst = Math.min(...lessonShares);
  const passed = average >= AVERAGE_PASS && worst >= EACH_PASS;
  console.log(`${passed ? "PASS" : "FAIL"}: lesson charts beat ${pct(average)} of random charts on average (need ${pct(AVERAGE_PASS)}), the weakest beats ${pct(worst)} (need ${pct(EACH_PASS)})`);
  if (!passed) process.exitCode = 1;
}

if (isMainThread) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
} else {
  const job = workerData as WorkerJob;
  parentPort?.postMessage(job.entries.map((entry) => gameWins(entry, job.games)));
}
