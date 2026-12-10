import { test } from "node:test";
import assert from "node:assert/strict";
import { effectivePhase, INITIAL_EVENT, isLocked, scrimmageSlot } from "../lib/event";
import { applyAction, getEvent, parseAction } from "../lib/server/event";

const MIN = 60_000;

test("build locks itself when the clock runs out", () => {
  const e = { ...INITIAL_EVENT, phase: "build" as const, buildStartedAt: 0, buildEndsAt: 60 * MIN };
  assert.equal(effectivePhase(e, 59 * MIN), "build");
  assert.equal(isLocked(e, 59 * MIN), false);
  assert.equal(effectivePhase(e, 60 * MIN), "locked");
  assert.equal(isLocked(e, 60 * MIN), true);
  assert.equal(isLocked({ ...e, phase: "results" }, 0), true);
  assert.equal(isLocked({ ...e, phase: "learn" }, 0), false);
});

test("scrimmage slots: every 15 minutes of build, once each, never after the lock", () => {
  const e = { ...INITIAL_EVENT, phase: "build" as const, buildStartedAt: 0, buildEndsAt: 60 * MIN };
  assert.equal(scrimmageSlot(e, 0, 10 * MIN).needed, false, "too early");
  assert.equal(scrimmageSlot(e, 0, 10 * MIN).nextAt, 15 * MIN);
  assert.deepEqual(scrimmageSlot(e, 0, 15 * MIN + 1), { slot: 1, needed: true, nextAt: 30 * MIN });
  assert.equal(scrimmageSlot(e, 15 * MIN + 30_000, 16 * MIN).needed, false, "slot 1 done");
  assert.equal(scrimmageSlot(e, 15 * MIN + 30_000, 30 * MIN).needed, true, "slot 2 due");
  assert.equal(scrimmageSlot(e, 13 * MIN, 15 * MIN).needed, false, "a manual run just before counts");
  assert.equal(scrimmageSlot(e, 5 * MIN, 15 * MIN).needed, true, "a manual run long before doesn't");
  assert.equal(scrimmageSlot(e, 0, 46 * MIN).nextAt, null, "no slot at the lock itself");
  assert.equal(scrimmageSlot(e, 0, 61 * MIN).needed, false, "locked");
  assert.equal(scrimmageSlot({ ...e, phase: "locked" }, 0, 20 * MIN).needed, false);
});

test("parseAction accepts only known actions and clamps minutes", () => {
  assert.deepEqual(parseAction({ type: "startBuild", minutes: 9999 }), { type: "startBuild", minutes: 180 });
  assert.deepEqual(parseAction({ type: "extend", minutes: "5" }), { type: "extend", minutes: 5 });
  for (const blank of ["", 0, -5, null, undefined, "abc"]) {
    assert.equal(parseAction({ type: "startBuild", minutes: blank }), null, `minutes ${String(blank)}`);
  }
  assert.equal(parseAction({ type: "phase", phase: "party" }), null);
  assert.equal(parseAction({ type: "launch" }), null);
});

test("start, extend after time out, lock early, reset (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  let e = await applyAction({ type: "startBuild", minutes: 60 }, 0);
  assert.equal(e.buildEndsAt, 60 * MIN);
  assert.equal(isLocked(e, 61 * MIN), true);
  e = await applyAction({ type: "extend", minutes: 5 }, 61 * MIN); // reopens from now, not from the old end
  assert.equal(e.buildEndsAt, 66 * MIN);
  assert.equal(isLocked(e, 62 * MIN), false);
  e = await applyAction({ type: "lock" }, 63 * MIN);
  assert.equal(effectivePhase(e, 63 * MIN), "locked");
  assert.equal(e.buildEndsAt, 63 * MIN);
  await applyAction({ type: "reset" }, 0);
  assert.deepEqual(await getEvent(), INITIAL_EVENT);
});
