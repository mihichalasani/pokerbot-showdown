import { test } from "node:test";
import assert from "node:assert/strict";
import { FEATURE_NAMES, type Feature, LESSONS, lessonFor, unlockedFeatures } from "../lib/lessons";
import { applyAction, getEvent } from "../lib/server/event";
import { getProgress, markDone } from "../lib/server/progress";

test("every setting is unlocked by exactly one lesson, and the lessons fit about 20 minutes", () => {
  const all = LESSONS.flatMap((l) => l.unlocks);
  assert.deepEqual([...all].sort(), (Object.keys(FEATURE_NAMES) as Feature[]).sort());
  assert.equal(new Set(all).size, all.length);
  const minutes = LESSONS.reduce((a, l) => a + l.minutes, 0);
  assert.ok(minutes >= 18 && minutes <= 24, `${minutes} minutes`);
  assert.equal(lessonFor("callThreshold"), 4);
});

test("unlocking follows finished lessons, or everything when the GM says so", () => {
  assert.equal(unlockedFeatures([], false).size, 0);
  assert.equal(unlockedFeatures([1], false).size, 0);
  assert.deepEqual([...unlockedFeatures([1, 2, 5], false)].sort(), ["aggression", "bluff", "seats"]);
  assert.equal(unlockedFeatures([], true).size, Object.keys(FEATURE_NAMES).length);
});

test("progress is per team and keeps every lesson (memory store)", async () => {
  await markDone("team-a", 3);
  await markDone("team-a", 1);
  await markDone("team-a", 3);
  assert.deepEqual(await getProgress("team-a"), [1, 3]);
  assert.deepEqual(await getProgress("team-b"), []);
  await assert.rejects(markDone("team-a", 99));
});

test("the GM unlock-all switch survives a reset", async () => {
  await applyAction({ type: "unlockAll", value: true }, 0);
  await applyAction({ type: "reset" }, 0);
  assert.equal((await getEvent()).unlockAll, true);
  await applyAction({ type: "unlockAll", value: false }, 0);
  assert.equal((await getEvent()).unlockAll, false);
});
