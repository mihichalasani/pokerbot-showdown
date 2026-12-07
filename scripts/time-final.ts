// Run on the projector laptop: npx tsx scripts/time-final.ts --teams 10
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { FINAL_GAMES } from "../lib/sim/formats";
import { mergeParts, runPart, splitGames, type PoolJob, type PoolPart } from "../lib/sim/pool";
import { playGame, typicalGame, type Contender } from "../lib/sim/series";
import { FIELDS } from "./fields";

const DEFAULT_TEAMS = 10;
// A 52-card deck must fit two cards per team and a five-card board.
const MAX_TEAMS = 23;
// Match the browser pool, which leaves one core for its main thread.
const MAX_WORKERS = 8;
const SEED = "projector-timing";
const PRACTICE_FIELD = FIELDS["sensible + nit"];

function teamCount(): number {
  if (process.argv.length === 2) return DEFAULT_TEAMS;
  const [option, value] = process.argv.slice(2);
  const teams = Number(value);
  if (process.argv.length !== 4 || option !== "--teams" || !Number.isInteger(teams) || teams < 2 || teams > MAX_TEAMS) {
    throw new Error(`Usage: npx tsx scripts/time-final.ts --teams <number of teams, 2 to ${MAX_TEAMS}>`);
  }
  return teams;
}

function waitForPart(worker: Worker): Promise<PoolPart> {
  return new Promise((resolve, reject) => {
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (code) => reject(new Error(`A final timing worker exited before returning results (${code})`)));
  });
}

async function timeFinal() {
  const teams = teamCount();
  const contenders: Contender[] = Array.from({ length: teams }, (_, team) => ({
    name: `Team ${team + 1}`,
    config: PRACTICE_FIELD[team % PRACTICE_FIELD.length].config,
  }));
  const workerCount = Math.min(MAX_WORKERS, Math.max(1, availableParallelism() - 1));
  const slices = splitGames(FINAL_GAMES, workerCount);
  console.log(`Timing ${FINAL_GAMES.toLocaleString()} games with ${teams} teams and ${slices.length} workers.`);
  const start = performance.now();
  const workers: Worker[] = [];

  try {
    const pending = slices.map((slice) => {
      const job: PoolJob = { contenders, seed: SEED, ...slice, featured: false };
      const worker = new Worker(__filename, { workerData: job });
      workers.push(worker);
      return waitForPart(worker);
    });
    const series = mergeParts(contenders, await Promise.all(pending));
    const game = typicalGame(series.handsPerGame);
    const featured = playGame(contenders, SEED, game, true);
    const elapsed = (performance.now() - start) / 1_000;
    console.log(`${elapsed.toFixed(2)} s including worker startup, standings and the ${featured.hands}-hand replay.`);
    console.log(`Winner: ${series.standings[0].name} with ${series.standings[0].wins.toLocaleString()} wins.`);
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}

if (isMainThread) {
  timeFinal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
} else {
  parentPort?.postMessage(runPart(workerData as PoolJob));
}
