// Load test: every team's laptops poll and save the way the builder does, plus the projector and GM
// screens, for a few minutes. Prints response times and errors per route. Run the server with
// count-redis.mjs to also get the Redis commands it sent (see audit/load/README.md).
// Run: npx tsx audit/load/load.ts [--teams 20] [--laptops 2] [--minutes 5]
import { readFileSync } from "node:fs";
import { STARTER_CHART } from "../../lib/bot/chartStarter";
import { addTeamAndLogin, arg, call, gmAction, login, percentile, removeAllTeams } from "./client";

const TEAMS = Number(arg("teams", "20"));
const LAPTOPS = Number(arg("laptops", "2"));
const MINUTES = Number(arg("minutes", "5"));
const COUNT_FILE = process.env.REDIS_COUNT_FILE;

// How often each screen asks, from the app: the builder polls the event every 10 s and a teammate's
// save every 30 s (Builder.tsx, useConfigSync.ts), the projector every 2 s, the GM console every 3 s.
// Saves and page loads are guesses at a busy team: a save a minute and a page load every 2 minutes per laptop.
const EVERY_MS = { event: 10_000, latestSave: 30_000, save: 60_000, page: 120_000, projector: 2_000, gm: 3_000 };

const times = new Map<string, number[]>();
const errors = new Map<string, number>();
const commandsSoFar = () => (COUNT_FILE ? (JSON.parse(readFileSync(COUNT_FILE, "utf8")) as { commands: number }).commands : 0);

async function record(route: string, request: Promise<{ status: number; ms: number }>) {
  try {
    const reply = await request;
    (times.get(route) ?? times.set(route, []).get(route)!).push(reply.ms);
    if (reply.status >= 400) errors.set(route, (errors.get(route) ?? 0) + 1);
  } catch {
    errors.set(route, (errors.get(route) ?? 0) + 1);
  }
}

/** Calls `ask` every `everyMs` until the run ends, starting at a random point so laptops don't line up. */
async function every(everyMs: number, until: number, ask: () => Promise<void>) {
  await new Promise((resolve) => setTimeout(resolve, Math.random() * everyMs));
  while (Date.now() < until) {
    const started = Date.now();
    await ask();
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, everyMs - (Date.now() - started))));
  }
}

async function main() {
  await removeAllTeams();
  await gmAction({ type: "reset" });
  await gmAction({ type: "startBuild", minutes: MINUTES + 10 });
  const laptops = [];
  for (let index = 0; index < TEAMS; index++) {
    const team = await addTeamAndLogin(`Load Test ${index + 1}`);
    laptops.push(team);
    // Each other laptop logs in with the same code and gets its own cookie.
    for (let extra = 1; extra < LAPTOPS; extra++) laptops.push({ ...team, cookie: await login(team.code) });
  }
  const startCommands = commandsSoFar();
  const until = Date.now() + MINUTES * 60_000;
  console.log(`${TEAMS} teams x ${LAPTOPS} laptops for ${MINUTES} minutes...`);
  await Promise.all([
    ...laptops.flatMap((laptop) => [
      every(EVERY_MS.event, until, () => record("GET /api/event", call("/api/event"))),
      every(EVERY_MS.latestSave, until, () => record("GET /api/config", call("/api/config", { cookie: laptop.cookie }))),
      every(EVERY_MS.save, until, () => record("POST /api/config", call("/api/config", { cookie: laptop.cookie, json: { config: STARTER_CHART } }))),
      every(EVERY_MS.page, until, () => record("GET /build", call("/build", { cookie: laptop.cookie }))),
    ]),
    every(EVERY_MS.projector, until, () => record("GET /api/event (projector)", call("/api/event"))),
    every(EVERY_MS.gm, until, () => record("GET /api/event (GM)", call("/api/event"))),
  ]);
  const commands = commandsSoFar() - startCommands;

  console.log("route | requests | p50 ms | p95 ms | max ms | errors");
  for (const [route, list] of times) {
    console.log(`${route} | ${list.length} | ${percentile(list, 0.5).toFixed(0)} | ${percentile(list, 0.95).toFixed(0)} | ${Math.max(...list).toFixed(0)} | ${errors.get(route) ?? 0}`);
  }
  if (COUNT_FILE) console.log(`Redis commands: ${commands} in ${MINUTES} minutes, ${Math.round(commands / MINUTES)} a minute`);
  await removeAllTeams();
  await gmAction({ type: "reset" });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
