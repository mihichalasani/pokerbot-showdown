// Compares tournament structures (antes, blind speed) on two fields that include a
// fold-everything bot: how long games run, and where that bot lands under the final's scoring
// (most wins). Under average finish it won with every structure tried, which is why we score on wins.
// Run: npm run structure [-- --games 600]
import { NO_ANTES, withAntes } from "../lib/poker/blinds";
import type { Structure } from "../lib/poker/tournament";
import { runSeries } from "../lib/sim/series";
import { FIELDS, NIT_NAME } from "./fields";

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : fallback;
};
const GAMES = arg("games", 600);

const CANDIDATES: { name: string; structure: Structure }[] = [
  { name: "No antes (current)", structure: { schedule: NO_ANTES, handsPerLevel: 10 } },
  { name: "Antes 10% of BB from level 4", structure: { schedule: withAntes(NO_ANTES, 3, 0.1), handsPerLevel: 10 } },
  { name: "Antes 10% of BB from the start", structure: { schedule: withAntes(NO_ANTES, 0, 0.1), handsPerLevel: 10 } },
  { name: "Antes 20% of BB from the start", structure: { schedule: withAntes(NO_ANTES, 0, 0.2), handsPerLevel: 10 } },
  { name: "Antes 20%, 12 hands per level", structure: { schedule: withAntes(NO_ANTES, 0, 0.2), handsPerLevel: 12 } },
  { name: "No antes, 7 hands per level", structure: { schedule: NO_ANTES, handsPerLevel: 7 } },
  { name: "Antes 50% of BB from the start", structure: { schedule: withAntes(NO_ANTES, 0, 0.5), handsPerLevel: 10 } },
  { name: "Antes 50%, 5 hands per level", structure: { schedule: withAntes(NO_ANTES, 0, 0.5), handsPerLevel: 5 } },
];

const fieldNames = Object.keys(FIELDS);
console.log(`\n${GAMES} games per field, ranked by most wins (the final's scoring). Fields: ${fieldNames.join(", ")}\n`);
console.log(`${"structure".padEnd(32)} hands/game   nit rank   nit avg finish   nit wins   field winners`);
for (const c of CANDIDATES) {
  const t = performance.now();
  const results = fieldNames.map((f) => runSeries(FIELDS[f], { games: GAMES, seed: "structure", structure: c.structure }));
  const hands = results.reduce((a, r) => a + r.avgHands, 0) / results.length;
  const nit = results.map((r) => ({ rank: r.standings.findIndex((s) => s.name === NIT_NAME) + 1, s: r.standings.find((s) => s.name === NIT_NAME)! }));
  const ranks = nit.map((n) => `#${n.rank}`).join(" / ");
  const finish = nit.map((n) => n.s.avgFinish.toFixed(2)).join(" / ");
  const wins = nit.map((n) => `${((n.s.wins / GAMES) * 100).toFixed(0)}%`).join(" / ");
  const winners = results.map((r) => r.standings[0].name).join(" / ");
  console.log(`${c.name.padEnd(32)} ${hands.toFixed(0).padStart(10)}   ${ranks.padStart(8)}   ${finish.padStart(14)}   ${wins.padStart(8)}   ${winners}`);
  void t;
}
console.log(`\nnit rank: where the fold-everything bot lands in each field (8 bots). Higher number is better for us.\n`);
