import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { HOUSE_BOTS } from "../lib/bot/house";
import { handFrames } from "../lib/replay/frames";
import { runSeries } from "../lib/sim/series";

const contenders = [{ name: "Starter", config: STARTER_CONFIG }, ...HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config }))];

test("frames replay a whole tournament without losing chips", () => {
  const f = runSeries(contenders, { games: 1, seed: "frames", featured: true }).featured!;
  const names = f.seats.map((c) => contenders[c].name);
  const total = f.logs[0].stacks.reduce((a, b) => a + b, 0);
  for (const log of f.logs) {
    const frames = handFrames(log, names);
    assert.equal(frames[0].kind, "start", `hand ${log.handNo} starts with blinds posted`);
    assert.equal(frames[frames.length - 1].kind, "win", `hand ${log.handNo} ends with a payout`);
    for (const fr of frames) {
      const chips = fr.seats.reduce((a, s) => a + s.stack, 0) + fr.pot;
      assert.equal(chips, total, `hand ${log.handNo} ${fr.kind}: ${fr.caption}`);
    }
    const last = frames[frames.length - 1];
    assert.equal(last.pot, 0);
    // The final frame's stacks are the next hand's starting stacks.
    const next = f.logs.find((l) => l.handNo === log.handNo + 1);
    if (next) assert.deepEqual(last.seats.map((s) => s.stack), next.stacks);
  }
});

test("action frames carry who acted and why", () => {
  const f = runSeries(contenders, { games: 1, seed: "frames", featured: true }).featured!;
  const names = f.seats.map((c) => contenders[c].name);
  const acts = handFrames(f.logs[0], names).filter((fr) => fr.kind === "act");
  assert.ok(acts.length > 0);
  for (const a of acts) {
    assert.ok(a.actor >= 0);
    assert.ok(a.caption.startsWith(names[a.actor]));
    assert.ok(a.reason && a.reason.length > 10);
  }
});
