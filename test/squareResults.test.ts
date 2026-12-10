import assert from "node:assert/strict";
import { test } from "node:test";
import { chartBot } from "../lib/bot/chartBot";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { HOUSE_BOTS } from "../lib/bot/house";
import { configBot } from "../lib/bot/configBot";
import { runTournament } from "../lib/poker/tournament";
import type { Bot } from "../lib/poker/types";
import { addHand, type TagTally } from "../lib/poker/tagTally";
import { MIN_USES_TO_TELL, squareStats } from "../lib/sim/chartCellStats";
import { runTest } from "../lib/sim/testRun";

const square = (tally: TagTally) => squareStats(tally).find((stats) => stats.square.category === "strong" && stats.square.situation === "small-bet")!;
const tallyOf = (results: number[]) => {
  const tally: TagTally = {};
  for (const result of results) addHand(tally, "strong small-bet", result);
  return tally;
};

test("a square's average and margin are in big blinds per time used", () => {
  const stats = square(tallyOf([2, 4, 6]));
  assert.equal(stats.uses, 3);
  assert.equal(stats.averageBB, 4);
  assert.ok(Math.abs(stats.marginBB! - 1.96 * Math.sqrt(4 / 3)) < 1e-9);
});

test("could be luck: fewer than 30 uses, or a margin that includes zero", () => {
  assert.equal(square(tallyOf(new Array(MIN_USES_TO_TELL - 1).fill(5))).couldBeLuck, true, "29 uses, however clear");
  assert.equal(square(tallyOf([...new Array(MIN_USES_TO_TELL - 1).fill(5), 6])).couldBeLuck, false, "30 clear uses");
  const noisy = Array.from({ length: 40 }, (_, index) => (index % 2 ? 10 : -9));
  assert.equal(square(tallyOf(noisy)).couldBeLuck, true, "average 0.5 with a wide margin");
  assert.equal(square({}).uses, 0);
  assert.equal(square({}).couldBeLuck, true);
});

test("only chart bots tag, tags name a real square, and a hand counts once per square", () => {
  const entrants = [{ name: "Chart", bot: chartBot(STARTER_CHART) }, ...HOUSE_BOTS.map((house) => ({ name: house.name, bot: configBot(house.config) }))];
  const result = runTournament(entrants, { seed: "squares" });
  const chartTally = result.tags[0];
  const tagged = Object.values(chartTally).reduce((sum, totals) => sum + totals.uses, 0);
  assert.ok(tagged > 0);
  for (const totals of Object.values(chartTally)) assert.ok(totals.uses <= result.hands, "at most once per hand for each square");
  assert.deepEqual(result.tags.slice(1), [{}, {}, {}, {}], "v1 bots don't tag decisions");
  for (const key of Object.keys(chartTally)) assert.match(key, /^(monster|strong|medium|draw|nothing) (checked-to|small-bet|big-bet)$/);
});

test("a chart practice run reports all 15 squares the same way every time", () => {
  const first = runTest({ config: STARTER_CHART, opponents: ["tight", "loose", "maniac", "station"], games: 20 });
  const again = runTest({ config: STARTER_CHART, opponents: ["tight", "loose", "maniac", "station"], games: 20 });
  assert.equal(first.squares?.length, 15);
  assert.deepEqual(first.squares, again.squares);
  assert.ok(first.squares!.some((stats) => stats.uses > 0));
});

test("a hand counts once for every tag used in it, with the same result for each", () => {
  // Every seat checks or calls to showdown, tagging each decision with its street.
  const caller: Bot = (view) => ({ action: view.legal.toCall === 0 ? { type: "check" } : { type: "call" }, tag: view.street });
  const result = runTournament([0, 1, 2].map((seat) => ({ name: `Seat ${seat}`, bot: caller })), { seed: "every-tag", maxHands: 1 });
  const tally = result.tags[0];
  assert.deepEqual(Object.keys(tally).sort(), ["flop", "preflop", "river", "turn"]);
  const results = Object.values(tally).map((totals) => totals.totalBB);
  for (const totals of Object.values(tally)) assert.equal(totals.uses, 1);
  assert.ok(results.every((value) => value === results[0]), "the same hand result for every street");
});
