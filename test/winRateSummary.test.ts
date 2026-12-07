import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeWinRate } from "../components/test/winRateSummary";
import { winRateInterval } from "../lib/sim/winRate";

const practice = (wins: number, games: number, players: number) =>
  summarizeWinRate({ winRate: wins / games, winRate95: winRateInterval(wins, games), players });

test("81 wins of 500 at a 5-bot table: the range on screen contains the real one, and says too close", () => {
  const summary = practice(81, 500, 5);
  const interval = winRateInterval(81, 500);
  assert.equal(summary.winRate, 16);
  assert.equal(summary.average, 20);
  assert.ok(summary.lowest <= interval.lower * 100 && summary.highest >= interval.upper * 100, "rounded outward");
  assert.deepEqual([summary.lowest, summary.highest], [13, 20]);
  assert.equal(summary.verdict, "close", "a range ending at the average is not 'worse'");
});

test("the verdict flips only when the whole range on screen clears the average of 20%", () => {
  assert.equal(practice(77, 500, 5).highest, 19);
  assert.equal(practice(77, 500, 5).verdict, "below", "77 wins: 12% to 19%");
  assert.equal(practice(78, 500, 5).highest, 20);
  assert.equal(practice(78, 500, 5).verdict, "close", "78 wins: 12% to 20%");
  assert.equal(practice(122, 500, 5).lowest, 20);
  assert.equal(practice(122, 500, 5).verdict, "close", "122 wins: 20% to 29%");
  assert.equal(practice(123, 500, 5).lowest, 21);
  assert.equal(practice(123, 500, 5).verdict, "above", "123 wins: 21% to 29%");
});
