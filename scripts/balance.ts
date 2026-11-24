// Looks for configs that are too good, so no team finds one setting that wins every time.
// 1. Random search: score random configs in a team-style test run against the house bots.
// 2. Put the best ones in a field with extreme strategies and see who wins.
// Run: npm run balance [-- --configs 80 --games 60]
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { HOUSE_BOTS } from "../lib/bot/house";
import { rangesFrom, SEAT_GROUPS } from "../lib/bot/ranges";
import { makeRng } from "../lib/poker/rng";
import { type Contender, POINTS, runSeries } from "../lib/sim/series";
import { JAM, NIT, NIT_NAME } from "./fields";

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : fallback;
};
const CONFIGS = arg("configs", 80);
const GAMES = arg("games", 60);
const rng = makeRng("balance");
const r = (lo: number, hi: number) => lo + rng.next() * (hi - lo);
const round = (x: number) => Math.round(x * 100) / 100;

function randomConfig(): BotConfig {
  const spec = Object.fromEntries(SEAT_GROUPS.map((s) => [s, [r(0.02, 0.5), r(0, 0.4)]])) as Parameters<typeof rangesFrom>[0];
  return {
    ranges: rangesFrom(spec),
    aggression: { flop: round(r(0, 1)), turn: round(r(0, 1)), river: round(r(0, 1)) },
    bluff: round(r(0, 0.5)), betSize: round(r(0.25, 1.5)), callThreshold: round(r(0.1, 0.8)),
    shortStackBB: Math.round(r(0, 30)), rules: [],
  };
}
const describe = (c: BotConfig) => {
  const share = (seat: (typeof SEAT_GROUPS)[number]) => Math.round((Object.keys(c.ranges[seat]).length / 169) * 100);
  return `plays ${SEAT_GROUPS.map(share).join("/")}% of grid, agg ${c.aggression.flop}/${c.aggression.turn}/${c.aggression.river}, ` +
    `bluff ${c.bluff}, bet ${c.betSize}, threshold ${c.callThreshold}, short ${c.shortStackBB}bb`;
};

const house: Contender[] = HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }));
// Score = share of games won, the same thing the final ranks on.
const testRun = (config: BotConfig, seed: string) => {
  const me = runSeries([{ name: "candidate", config }, ...house], { games: GAMES, seed }).standings.find((s) => s.name === "candidate")!;
  return me.wins / GAMES;
};
const pct = (x: number) => `${(x * 100).toFixed(0)}%`.padStart(4);

console.log(`\n1. Test runs vs the 4 house bots (5 bots, ${GAMES} games, win rate, random would be 20%)\n`);
console.log(`   starter config:      ${pct(testRun(STARTER_CONFIG, "probe"))}`);
console.log(`   fold-everything bot: ${pct(testRun(NIT, "probe"))}`);
const scored = Array.from({ length: CONFIGS }, () => {
  const config = randomConfig();
  return { config, score: testRun(config, "probe") };
}).sort((a, b) => b.score - a.score);
const top = scored.slice(0, 5);
top.forEach((s, i) => console.log(`   random #${i + 1}: ${pct(s.score)}  ${describe(s.config)}`));
console.log(`   worst random: ${pct(scored[scored.length - 1].score)}  ${describe(scored[scored.length - 1].config)}`);

// Re-test the best on fresh seeds: a config that only won by luck falls back toward 20%.
console.log(`\n   best random on new seeds: ${pct(testRun(top[0].config, "fresh"))}`);

const field: Contender[] = [
  ...top.slice(0, 3).map((s, i) => ({ name: `random #${i + 1}`, config: s.config })),
  { name: "Jam everything", config: JAM },
  { name: NIT_NAME, config: NIT },
  { name: "Starter", config: STARTER_CONFIG },
  { name: "Tight", config: HOUSE_BOTS[0].config },
  { name: "Maniac", config: HOUSE_BOTS[2].config },
];
const FIELD_GAMES = GAMES * 4;
console.log(`\n2. Best randoms vs extreme strategies (8 bots, ${FIELD_GAMES} games, random would be 4.50)\n`);
const EXTREMES = ["Jam everything", NIT_NAME];
const SCORING_NAMES = { finish: "average finish", points: `average points (${POINTS.join("/")})`, wins: "most wins" };
for (const scoring of ["finish", "points", "wins"] as const) {
  const result = runSeries(field, { games: FIELD_GAMES, seed: "field", scoring });
  console.log(`   ranked by ${SCORING_NAMES[scoring]}:`);
  result.standings.forEach((s, i) =>
    console.log(`   ${i + 1}  ${s.name.padEnd(16)} finish ${s.avgFinish.toFixed(2)}  points ${s.avgPoints.toFixed(2)}  wins ${s.wins}`));
  const leader = result.standings[0].name;
  console.log(EXTREMES.includes(leader)
    ? `   WARNING: "${leader}" wins under this scoring. An extreme strategy beats real thinking.\n`
    : `   No extreme strategy wins under this scoring.\n`);
}
