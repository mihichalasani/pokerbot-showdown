import assert from "node:assert/strict";
import { test } from "node:test";
import { chartBot } from "../lib/bot/chartBot";
import { actionsFor, type ChartConfig, POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS } from "../lib/bot/chartConfig";
import { parseChartConfig } from "../lib/bot/chartParse";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { isChart, teamBot } from "../lib/bot/teamBot";
import { STARTER_CONFIG } from "../lib/bot/config";
import { makeRng } from "../lib/poker/rng";
import { StatsBook } from "../lib/poker/stats";
import { newHand, play } from "./helpers";

const ctx = () => ({ rng: makeRng("chart-bot-test"), handNo: 0, stats: new StatsBook(9) });
const withSquare = (patch: Partial<ChartConfig["postflop"]>): ChartConfig => ({
  ...STARTER_CHART, postflop: { ...STARTER_CHART.postflop, ...patch },
});

/** Three players see a flop of Kd 8c 2h with 60 in the pot. After the flop seat 1 acts first, then 2, then 0. */
const toFlop = (hole: string, seat = 1) => {
  const hand = newHand([1_000, 1_000, 1_000], 0, { [seat]: hole }, "Kd 8c 2h 5s 3c");
  play(hand, [0, "c"], [1, "c"], [2, "x"]);
  return hand;
};

test("the starter chart passes validation untouched", () => {
  const { config, errors } = parseChartConfig(JSON.parse(JSON.stringify(STARTER_CHART)));
  assert.deepEqual(errors, []);
  assert.deepEqual(config, STARTER_CHART);
});

test("every starter square uses an action its column allows", () => {
  for (const category of POSTFLOP_CATEGORIES) {
    for (const situation of POSTFLOP_SITUATIONS) {
      assert.ok(actionsFor(situation).includes(STARTER_CHART.postflop[category][situation]), `${category} ${situation}`);
    }
  }
});

test("a chart with a wrong square or short stack falls back and says why", () => {
  const broken = JSON.parse(JSON.stringify(STARTER_CHART));
  broken.postflop.nothing["checked-to"] = "fold";
  broken.postflop.strong["big-bet"] = "check";
  broken.shortStackBB = 12;
  const { config, errors } = parseChartConfig(broken);
  assert.equal(config.postflop.nothing["checked-to"], STARTER_CHART.postflop.nothing["checked-to"]);
  assert.equal(config.postflop.strong["big-bet"], STARTER_CHART.postflop.strong["big-bet"]);
  assert.equal(config.shortStackBB, STARTER_CHART.shortStackBB);
  assert.equal(errors.length, 3);
});

test("checked to with a Strong hand, the bot bets the size its square names", () => {
  const hand = toFlop("Ks Qh");
  const decision = chartBot(withSquare({ strong: { "checked-to": "two-thirds-pot", "small-bet": "call", "big-bet": "call" } }))(hand.view(), ctx());
  assert.deepEqual(decision.action, { type: "raise", to: 40 });
  assert.equal(decision.reason?.text, "Bet 40: Strong hand checked to you, so the chart says bet 2/3 pot");
});

test("facing a big bet with Nothing, the bot folds when its square says fold", () => {
  const hand = toFlop("7s 4h", 2);
  play(hand, [1, 60]);
  const decision = chartBot(STARTER_CHART)(hand.view(), ctx());
  assert.deepEqual(decision.action, { type: "fold" });
  assert.match(decision.reason?.text ?? "", /Nothing hand facing a big bet/);
});

test("facing a raise uses the big-bet square", () => {
  const hand = toFlop("Ks Jh", 0);
  play(hand, [1, 20], [2, 40]);
  const config = withSquare({ medium: { "checked-to": "check", "small-bet": "call", "big-bet": "fold" } });
  assert.deepEqual(chartBot(config)(hand.view(), ctx()).action, { type: "fold" });
});

test("short stacks go all-in at the limit, not just under it", () => {
  const atLimit = newHand([200, 1_000, 1_000], 0, { 0: "As Kh" });
  const decision = chartBot({ ...STARTER_CHART, shortStackBB: 10 })(atLimit.view(), ctx());
  assert.equal(atLimit.toAct, 0);
  assert.deepEqual(decision.action, { type: "raise", to: 200 });
  assert.match(decision.reason?.text ?? "", /at or under 10/);
});

test("teamBot plays charts with the chart bot and slider configs with the v1 bot", () => {
  assert.equal(isChart(STARTER_CHART), true);
  assert.equal(isChart(STARTER_CONFIG), false);
  const hand = toFlop("Ks Qh");
  assert.match(teamBot(STARTER_CHART)(hand.view(), ctx()).reason?.text ?? "", /the chart says/);
  assert.doesNotMatch(teamBot(STARTER_CONFIG)(hand.view(), ctx()).reason?.text ?? "", /the chart says/);
});
