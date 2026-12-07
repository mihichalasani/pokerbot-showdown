// Experiment C: true win rate (2,000 games) vs what a team's one 100-game test run shows.
import { STARTER_CONFIG, type BotConfig } from "../../lib/bot/config";
import { HOUSE_BOTS } from "../../lib/bot/house";
import { styleById, styleRanges } from "../../lib/bot/styles";
import { runSeries } from "../../lib/sim/series";
import { TEST_SEED } from "../../lib/sim/testRun";

const house = HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }));
const S = STARTER_CONFIG;
const ALL: [string, BotConfig][] = [
  ["starter (Balanced)", S],
  ["Picky style", { ...S, ranges: styleRanges(styleById("picky")) }],
  ["Loose style", { ...S, ranges: styleRanges(styleById("loose")) }],
  ["solid: thr 55, bluff 8, bet 75", { ...S, callThreshold: 0.55, bluff: 0.08, betSize: 0.75 }],
  ["bluff 35%", { ...S, bluff: 0.35 }],
  ["bluff 0%", { ...S, bluff: 0 }],
  ["call threshold 55%", { ...S, callThreshold: 0.55 }],
  ["call threshold 20%", { ...S, callThreshold: 0.2 }],
  ["bet size 120%", { ...S, betSize: 1.2 }],
  ["aggression 90% all streets", { ...S, aggression: { flop: 0.9, turn: 0.9, river: 0.9 } }],
  ["short stack off", { ...S, shortStackBB: 0 }],
  ["short stack 20 BB", { ...S, shortStackBB: 20 }],
];
const part = Number(process.argv[2] ?? 0), parts = Number(process.argv[3] ?? 1);
const BIG = 2000;
const rate = (config: BotConfig, seed: string, games: number) =>
  runSeries([{ name: "me", config }, ...house], { games, seed }).standings.find((s) => s.name === "me")!.wins / games;
ALL.forEach(([name, cfg], i) => {
  if (i % parts !== part) return;
  const test = rate(cfg, TEST_SEED, 100);
  const truth = rate(cfg, "truth", BIG);
  console.log(JSON.stringify({ name, test, truth }));
});
