// Experiment D: does the 2,000-game final pick the same winner with a different seed?
import { STARTER_CONFIG, type BotConfig } from "../../lib/bot/config";
import { styleById, styleRanges } from "../../lib/bot/styles";
import { runSeries } from "../../lib/sim/series";
import { FINAL_GAMES } from "../../lib/sim/formats";

const S = STARTER_CONFIG;
// A plausible room: most teams nudge the starter, a few try something bolder.
const FIELD: { name: string; config: BotConfig }[] = [
  { name: "starter", config: S },
  { name: "picky", config: { ...S, ranges: styleRanges(styleById("picky")) } },
  { name: "loose", config: { ...S, ranges: styleRanges(styleById("loose")) } },
  { name: "solid", config: { ...S, callThreshold: 0.55, bluff: 0.08, betSize: 0.75 } },
  { name: "thr55", config: { ...S, callThreshold: 0.55 } },
  { name: "bluffy", config: { ...S, bluff: 0.35 } },
  { name: "bigbets", config: { ...S, betSize: 1.2 } },
  { name: "aggro", config: { ...S, aggression: { flop: 0.9, turn: 0.9, river: 0.9 } } },
  { name: "short20", config: { ...S, shortStackBB: 20 } },
  { name: "loose+thr50", config: { ...S, ranges: styleRanges(styleById("loose")), callThreshold: 0.5 } },
];
const seed = process.argv[2] ?? "room-seed-1";
const t0 = Date.now();
const r = runSeries(FIELD, { games: FINAL_GAMES, seed });
console.log(JSON.stringify({ seed, secs: (Date.now() - t0) / 1000, avgHands: r.avgHands, standings: r.standings.map((s) => [s.name, s.wins]) }));
