// Experiment E: does the builder's default rule ("the raiser folds to bets > 60%: bluff +20%") help, and when does it fire?
import { STARTER_CONFIG, type BotConfig, type Rule } from "../../lib/bot/config";
import { HOUSE_BOTS } from "../../lib/bot/house";
import { playGame, runSeries } from "../../lib/sim/series";

const house = HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }));
const rule = (who: "raiser" | "table"): Rule => ({ if: { who, stat: "foldToBet", op: ">", value: 0.6 }, then: { setting: "bluff", op: "+", value: 0.2 } });
const variants: [string, BotConfig][] = [
  ["starter, no rules", STARTER_CONFIG],
  ["starter + builder's default rule (raiser)", { ...STARTER_CONFIG, rules: [rule("raiser")] }],
  ["starter + same rule on the table", { ...STARTER_CONFIG, rules: [rule("table")] }],
];
for (const [name, config] of variants) {
  const contenders = [{ name: "me", config }, ...house];
  const me = runSeries(contenders, { games: 2000, seed: "rules" }).standings.find((s) => s.name === "me")!;
  let decisions = 0, fired = 0;
  for (let g = 0; g < 100; g++) {
    const game = playGame(contenders, "rules-log", g, true);
    const mySeat = game.seats.indexOf(0);
    for (const log of game.logs) for (const e of log.events) {
      if (e.t !== "act" || e.p !== mySeat) continue;
      decisions++;
      if (e.reason?.text.startsWith("Rule:")) { fired++; }
    }
  }
  console.log(JSON.stringify({ name, winRate: me.wins / 2000, ruleFiredShareOfDecisions: decisions ? fired / decisions : 0 }));
}
