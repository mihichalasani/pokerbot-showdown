import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeWinRate } from "../components/test/winRateSummary";
import { SCRIMMAGE_GAMES } from "../lib/sim/formats";
import { scrimmageRates } from "../lib/sim/scrimmageRates";
import { winRateInterval } from "../lib/sim/winRate";

test("a scrimmage place shows the same whole percents and luck range as a practice run", () => {
  for (const wins of [0, 1, 137, 250, 500, 1999, 2000]) {
    const practice = summarizeWinRate({ winRate: wins / SCRIMMAGE_GAMES, winRate95: winRateInterval(wins, SCRIMMAGE_GAMES), players: 8 });
    const [place] = scrimmageRates([{ wins }], SCRIMMAGE_GAMES);
    assert.deepEqual([place.winRate, place.lowest, place.highest], [practice.winRate, practice.lowest, practice.highest], `${wins} wins`);
  }
});

test("neighbouring places are too close to call only when their luck ranges overlap", () => {
  // At 2,000 games the range is about 2 points either way.
  const rates = scrimmageRates([{ wins: 400 }, { wins: 380 }, { wins: 250 }], 2_000);
  assert.equal(rates[0].tooCloseToAbove, false, "1st has nobody above");
  assert.equal(rates[1].tooCloseToAbove, true, "20% and 19% overlap");
  assert.equal(rates[2].tooCloseToAbove, false, "13% is clearly below 19%");
});
