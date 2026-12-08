import { test } from "node:test";
import assert from "node:assert/strict";
import { CHECKPOINT_GAMES, checkpointAt, checkpointsFrom, standingsFromTotals, validCheckpoints } from "../lib/finalTotals";
import { makeRng } from "../lib/poker/rng";
import { standingsFrom } from "../lib/sim/series";

/** Seeded places[team][game]: each game deals places 1..teams in a shuffled order. */
function randomPlaces(teams: number, games: number, seed: string): number[][] {
  const rng = makeRng(seed);
  const places = Array.from({ length: teams }, () => [] as number[]);
  for (let game = 0; game < games; game++) {
    const order = Array.from({ length: teams }, (_, i) => i + 1);
    for (let i = order.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    order.forEach((place, team) => places[team].push(place));
  }
  return places;
}

const names = (teams: number) => Array.from({ length: teams }, (_, i) => ({ name: `Team ${i}` }));
const summary = (s: { index: number; wins: number; avgFinish: number }) => [s.index, s.wins, Number(s.avgFinish.toFixed(9))];

test("final standings from the totals match standings from every game's places", () => {
  for (const [teams, games] of [[4, 1000], [10, 2050], [16, 3000]]) {
    const places = randomPlaces(teams, games, `totals-${teams}`);
    const full = standingsFrom(names(teams), places).map(summary);
    const totals = standingsFromTotals(names(teams), checkpointsFrom(places).at(-1) ?? null).map(summary);
    assert.deepEqual(totals, full, `${teams} teams, ${games} games`);
  }
});

test("each checkpoint matches the standings over that many games", () => {
  const places = randomPlaces(6, 750, "partial");
  const checkpoints = checkpointsFrom(places);
  assert.deepEqual(checkpoints.map((c) => c.games), [100, 200, 300, 400, 500, 600, 700, 750], "a last checkpoint covers the leftover games");
  for (const checkpoint of checkpoints) {
    const sliced = places.map((teamPlaces) => teamPlaces.slice(0, checkpoint.games));
    assert.deepEqual(standingsFromTotals(names(6), checkpoint).map(summary), standingsFrom(names(6), sliced).map(summary));
  }
});

test("the leaderboard shows the latest checkpoint already reached", () => {
  const checkpoints = checkpointsFrom(randomPlaces(3, 350, "reveal"));
  assert.equal(checkpointAt(checkpoints, 0), null);
  assert.equal(checkpointAt(checkpoints, CHECKPOINT_GAMES - 1), null);
  assert.equal(checkpointAt(checkpoints, 250)?.games, 200);
  assert.equal(checkpointAt(checkpoints, 350)?.games, 350);
  assert.ok(standingsFromTotals(names(3), null).every((s) => s.wins === 0), "before any checkpoint everyone is at zero");
});

test("uploads must count every team and end at the final's game count", () => {
  const checkpoints = checkpointsFrom(randomPlaces(4, 300, "upload"));
  assert.ok(validCheckpoints(checkpoints, 4, 300));
  assert.ok(!validCheckpoints(checkpoints, 5, 300), "wrong team count");
  assert.ok(!validCheckpoints(checkpoints, 4, 400), "doesn't reach the last game");
  assert.ok(!validCheckpoints([...checkpoints].reverse(), 4, 300), "out of order");
  assert.ok(!validCheckpoints([], 4, 300));
});

test("16 teams x 20,000 games stays far under Upstash's 1 MB request limit", () => {
  const bytes = JSON.stringify(checkpointsFrom(randomPlaces(16, 20_000, "size"))).length;
  console.log(`totals for 16 teams x 20,000 games: ${(bytes / 1024).toFixed(1)} KB`);
  assert.ok(bytes < 100_000, `${bytes} bytes`);
});

test("the saved final keeps totals out of the meta that every poll reads (memory store)", async () => {
  const { finalMeta, getFinal, saveFinal, clearFinal } = await import("../lib/server/final");
  const teams = Array.from({ length: 16 }, (_, i) => ({ id: `t${i}`, name: `Team ${i}`, color: "#000", v: 1, hash: i }));
  const checkpoints = checkpointsFrom(randomPlaces(16, 20_000, "saved"));
  await saveFinal({ seed: "s", at: 1, games: 20_000, engine: "test", teams, game: 0, seats: teams.map((_, i) => i) }, checkpoints, []);
  const meta = await finalMeta();
  assert.ok(meta && !("places" in meta) && !("checkpoints" in meta));
  assert.ok(JSON.stringify(meta).length < 3_000, "meta stays tiny");
  assert.deepEqual((await getFinal())?.checkpoints, checkpoints);
  await clearFinal();
  assert.equal(await getFinal(), null);
});
