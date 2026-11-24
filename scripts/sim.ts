// Plays house bots against each other and checks speed against the plan's budget.
// Run: npm run sim [-- --games 200]
import { STARTER_CONFIG } from "../lib/bot/config";
import { configBot } from "../lib/bot/configBot";
import { HOUSE_BOTS } from "../lib/bot/house";
import { runTournament } from "../lib/poker/tournament";
import type { Bot } from "../lib/poker/types";
import { FINAL_GAMES, TEST_GAMES } from "../lib/sim/formats";
import { type Contender, runSeries } from "../lib/sim/series";

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : fallback;
};
const GAMES = arg("games", 200);

// An 8-bot field, the size of a typical final table.
const field: Contender[] = [
  ...HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config })),
  { name: "Starter", config: STARTER_CONFIG },
  { name: "Starter 2", config: STARTER_CONFIG },
  { name: "Tight 2", config: HOUSE_BOTS[0].config },
  { name: "Maniac 2", config: HOUSE_BOTS[2].config },
];

let t = performance.now();
const series = runSeries(field, { games: GAMES, seed: "sim" });
const seriesMs = performance.now() - t;
console.log(`\n${GAMES} games, 8 bots, ${series.avgHands.toFixed(0)} hands per game on average\n`);
console.log("  #  bot               wins  avg finish");
series.standings.forEach((s, i) => {
  console.log(`  ${i + 1}  ${s.name.padEnd(17)} ${String(s.wins).padStart(4)}  ${s.avgFinish.toFixed(2).padStart(10)}`);
});

// Speed: count decisions with a wrapper so we can report time per decision.
let decisions = 0;
const counted = (bot: Bot): Bot => (v, ctx) => { decisions++; return bot(v, ctx); };
t = performance.now();
const PERF_GAMES = 30;
for (let g = 0; g < PERF_GAMES; g++) {
  runTournament(field.map((c) => ({ name: c.name, bot: counted(configBot(c.config)) })), { seed: `perf${g}` });
}
const perfMs = performance.now() - t;
const perGame = perfMs / PERF_GAMES;
const perDecision = perfMs / decisions;

// A team's test run: team + 4 house bots.
t = performance.now();
runSeries([{ name: "Team", config: STARTER_CONFIG }, ...HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }))], { games: TEST_GAMES, seed: "test-run" });
const testRunMs = performance.now() - t;

const line = (label: string, value: string, budget: string, ok: boolean) =>
  console.log(`  ${ok ? "ok  " : "SLOW"} ${label.padEnd(30)} ${value.padStart(10)}   budget ${budget}`);
console.log(`\nSpeed (one thread; the final splits across worker threads)\n`);
line("one decision", `${(perDecision * 1000).toFixed(0)} us`, "500 us", perDecision < 0.5);
line("one 8-bot tournament", `${perGame.toFixed(0)} ms`, "200 ms", perGame < 200);
line(`a team test run (${TEST_GAMES} games)`, `${(testRunMs / 1000).toFixed(2)} s`, "3 s", testRunMs < 3000);
const finalMs = perGame * FINAL_GAMES;
line(`final, ${FINAL_GAMES} games, 1 thread`, `${(finalMs / 1000).toFixed(1)} s`, "60 s with workers", finalMs / 4 < 60000);
console.log(`\n  (${GAMES}-game series took ${(seriesMs / 1000).toFixed(1)} s)\n`);
