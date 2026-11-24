import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { STARTING_STACK } from "../lib/poker/blinds";
import { blankCounters, lineOf } from "../lib/poker/stats";
import { coachNotes } from "../lib/sim/coach";
import { runTest } from "../lib/sim/testRun";

test("a test run adds up, and the sample game is consistent", () => {
  const r = runTest({ config: STARTER_CONFIG, opponents: ["tight", "loose", "maniac", "station"], games: 12 });
  assert.equal(r.players, 5);
  assert.equal(r.placeCounts.reduce((a, b) => a + b, 0), 12);
  assert.equal(r.placeCounts[0], r.wins);
  assert.equal(r.winRate, r.wins / 12);
  assert.ok(r.stats.hands > 100);
  const s = r.sample;
  assert.equal(s.names[s.you], "Your bot");
  assert.equal(s.chips[0], STARTING_STACK);
  assert.ok(s.worst.every((i) => i >= 0 && i < s.logs.length));
  assert.ok(s.worst.length <= 4);
});

test("test runs are reproducible: same bot, same result", () => {
  const a = runTest({ config: STARTER_CONFIG, opponents: ["tight", "maniac"], games: 8 });
  const b = runTest({ config: STARTER_CONFIG, opponents: ["tight", "maniac"], games: 8 });
  assert.deepEqual(a.placeCounts, b.placeCounts);
  assert.deepEqual(a.stats, b.stats);
});

test("progress reaches the total", () => {
  const seen: number[] = [];
  runTest({ config: STARTER_CONFIG, opponents: ["station"], games: 5 }, (done) => seen.push(done));
  assert.deepEqual(seen, [1, 2, 3, 4, 5]);
});

test("coach notes react to the stats", () => {
  const c = { ...blankCounters(), hands: 1000, vpip: 100, pfr: 90, bets: 50, calls: 200, folds: 100, facedBet: 150, showdowns: 50, showdownWins: 30 };
  const base = { games: 100, players: 5, winRate: 0.2, avgFinish: 3, placeCounts: [20, 20, 20, 20, 20] };
  const notes = coachNotes({ ...base, stats: lineOf(c) }, STARTER_CONFIG);
  assert.ok(notes.some((n) => n.text.startsWith("You play only 10% of hands")));
  assert.ok(notes.some((n) => n.setting === "aggression"));

  const survivor = coachNotes({ ...base, stats: lineOf({ ...c, vpip: 250, pfr: 200 }), winRate: 0.05, avgFinish: 2.2, placeCounts: [5, 60, 20, 10, 5] }, STARTER_CONFIG);
  assert.match(survivor[0].text, /The final counts wins/);

  const winner = coachNotes({ ...base, stats: lineOf({ ...c, vpip: 250, pfr: 200, bets: 150 }), winRate: 0.4 }, STARTER_CONFIG);
  assert.ok(winner.some((n) => n.tone === "good"));
});
