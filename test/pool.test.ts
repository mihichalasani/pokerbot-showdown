import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { HOUSE_BOTS } from "../lib/bot/house";
import { FINAL_GAMES } from "../lib/sim/formats";
import { mergeParts, runPart, splitGames } from "../lib/sim/pool";
import { playGame, runSeries, typicalGame } from "../lib/sim/series";

const contenders = [{ name: "Starter", config: STARTER_CONFIG }, ...HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }))];

test("splitGames covers every game exactly once", () => {
  assert.equal(FINAL_GAMES, 20_000);
  for (const [total, workers] of [[FINAL_GAMES, 7], [10, 3], [5, 8], [1, 1]] as const) {
    const slices = splitGames(total, workers);
    assert.equal(slices.reduce((a, s) => a + s.games, 0), total);
    slices.forEach((s, i) => assert.equal(s.firstGame, i === 0 ? 0 : slices[i - 1].firstGame + slices[i - 1].games));
    assert.ok(slices.length <= workers);
  }
});

test("a series split across workers equals one long run", () => {
  const whole = runSeries(contenders, { games: 24, seed: "pool", featured: true });
  const parts = splitGames(24, 4).map((s) => runPart({ contenders, seed: "pool", ...s, featured: s.firstGame === 0 }));
  const merged = mergeParts(contenders, parts.reverse()); // arrival order doesn't matter
  assert.deepEqual(merged.places, whole.places);
  assert.deepEqual(merged.standings.map((s) => [s.name, s.wins]), whole.standings.map((s) => [s.name, s.wins]));
  assert.equal(merged.avgHands, whole.avgHands);
  assert.equal(merged.featured?.logs.length, whole.featured?.logs.length);
  assert.deepEqual(merged.handsPerGame, whole.handsPerGame);
});

test("the featured game is a typical-length game, and replays exactly", () => {
  assert.equal(typicalGame([40, 155, 70, 68, 90]), 2); // median 70
  const r = runSeries(contenders, { games: 9, seed: "typical" });
  const g = typicalGame(r.handsPerGame);
  const replay = playGame(contenders, "typical", g, true);
  assert.equal(replay.hands, r.handsPerGame[g]);
  assert.equal(replay.logs.length, replay.hands);
  replay.seats.forEach((c, seat) => assert.equal(r.places[c][g], replay.places[seat]));
});
