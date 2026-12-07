// Experiment A and B: how noisy is a team's 100-game test run, and do fixed decks cancel luck?
import { STARTER_CONFIG, type BotConfig } from "../../lib/bot/config";
import { HOUSE_BOTS } from "../../lib/bot/house";
import { runSeries } from "../../lib/sim/series";
import { TEST_SEED } from "../../lib/sim/testRun";

const house = HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }));
function run(config: BotConfig, seed: string, games: number) {
  const r = runSeries([{ name: "me", config }, ...house], { games, seed });
  const me = r.standings.find((s) => s.name === "me")!;
  return { winRate: me.wins / games, places: r.places[0] };
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)); };
const pct = (x: number) => (x * 100).toFixed(1) + "%";

const SEEDS = 30;
const rates = Array.from({ length: SEEDS }, (_, i) => run(STARTER_CONFIG, `noise-${i}`, 100).winRate);
console.log(`A. Starter, ${SEEDS} independent 100-game test runs vs the 4 house bots`);
console.log(`   mean ${pct(mean(rates))}, sd ${pct(sd(rates))}, min ${pct(Math.min(...rates))}, max ${pct(Math.max(...rates))}`);

const base = run(STARTER_CONFIG, TEST_SEED, 100);
const tweaks: [string, BotConfig][] = [
  ["bluff 15% -> 16%", { ...STARTER_CONFIG, bluff: 0.16 }],
  ["bet size 66% -> 67%", { ...STARTER_CONFIG, betSize: 0.67 }],
  ["call threshold 35% -> 36%", { ...STARTER_CONFIG, callThreshold: 0.36 }],
  ["flop aggression 60% -> 61%", { ...STARTER_CONFIG, aggression: { ...STARTER_CONFIG.aggression, flop: 0.61 } }],
];
console.log(`\nB. Same fixed test decks (TEST_SEED), starter = ${pct(base.winRate)}. Tiny 1-point tweaks:`);
for (const [name, cfg] of tweaks) {
  const t = run(cfg, TEST_SEED, 100);
  const same = t.places.filter((p, g) => p === base.places[g]).length;
  console.log(`   ${name.padEnd(28)} win rate ${pct(t.winRate).padStart(6)}  (games with the same finish place as before: ${same}/100)`);
}
