import { test } from "node:test";
import assert from "node:assert/strict";
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { INITIAL_EVENT, lockTime } from "../lib/event";
import { saveConfig } from "../lib/server/configs";
import { applyAction } from "../lib/server/event";
import { configsForRun, SETTLE_MS, settleDelay } from "../lib/server/lockSnapshot";
import { addTeam } from "../lib/server/teams";

const MIN = 60_000;
const withBluff = (bluff: number): BotConfig => ({ ...STARTER_CONFIG, bluff });
/** Looks up as if the GM clicked Run well after the lock, so tests never wait. */
const playing = async (teamId: string, lockedAt: number | null) =>
  (await configsForRun([teamId], lockedAt, (lockedAt ?? 0) + SETTLE_MS))[0];

test("lock time: the GM's lock, or the end of the clock, or none while building", () => {
  const building = { ...INITIAL_EVENT, phase: "build" as const, buildStartedAt: 0, buildEndsAt: 60 * MIN };
  assert.equal(lockTime(building, 30 * MIN), null);
  assert.equal(lockTime(building, 61 * MIN), 60 * MIN, "the clock ran out, lockedAt stays null");
  assert.equal(lockTime({ ...building, phase: "locked", lockedAt: 45 * MIN, buildEndsAt: 45 * MIN }, 50 * MIN), 45 * MIN);
  assert.equal(lockTime(INITIAL_EVENT, 0), null, "never built, never locked");
});

test("once locked, a team plays its newest version saved at or before the lock (memory store)", async () => {
  const team = await addTeam("Snapshot", ["A"]);
  await saveConfig(team.id, withBluff(0.1), 10 * MIN);
  await saveConfig(team.id, withBluff(0.2), 20 * MIN);
  await saveConfig(team.id, withBluff(0.3), 20 * MIN + 1); // landed just after the lock

  assert.equal((await playing(team.id, null))?.config.bluff, 0.3, "unlocked: the latest save");
  assert.equal((await playing(team.id, 20 * MIN))?.v, 2, "a save at the lock time itself counts");
  assert.equal(await playing(team.id, 5 * MIN), null, "nothing saved by the lock: the final uses the starter");
});

test("a save in flight at the lock can't change the snapshot between runs (memory store)", async () => {
  const team = await addTeam("In flight", ["A"]);
  const lockedAt = 100;
  const firstRun = await playing(team.id, lockedAt);
  await saveConfig(team.id, withBluff(0.2), 99); // stamped before the lock, written after the first run
  const secondRun = await playing(team.id, lockedAt);
  assert.equal(firstRun, null);
  assert.equal(secondRun, null, "the second run plays what the first one did");
});

test("a save stamped before the lock but written after it still counts, every run (memory store)", async () => {
  const team = await addTeam("Late write", ["A"]);
  await saveConfig(team.id, withBluff(0.1), 80);
  const lockedAt = 100;
  await saveConfig(team.id, withBluff(0.2), 99); // accepted before the lock, landed after it, before the first Run
  assert.equal((await playing(team.id, lockedAt))?.config.bluff, 0.2);
  assert.equal((await playing(team.id, lockedAt))?.config.bluff, 0.2);
});

test("the snapshot waits until saves stamped before the lock have landed", () => {
  assert.equal(settleDelay(100, 100), SETTLE_MS, "Run clicked right at the lock waits the full settle time");
  assert.equal(settleDelay(100, 100 + SETTLE_MS - 1), 1);
  assert.equal(settleDelay(100, 100 + SETTLE_MS), 0, "minutes later, as usual, no wait");
  assert.ok(SETTLE_MS > 5_000, "longer than the Redis timeout");
});

test("Lock after the clock ran out, or a second Lock, keeps the first cutoff (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  await applyAction({ type: "startBuild", minutes: 1 }, 0);
  let event = await applyAction({ type: "lock" }, 65_000);
  assert.equal(event.lockedAt, 60_000, "the clock ran out at 60 s; clicking Lock at 65 s doesn't move it");
  event = await applyAction({ type: "lock" }, 70_000);
  assert.equal(event.lockedAt, 60_000, "a repeated Lock doesn't move it either");
  event = await applyAction({ type: "phase", phase: "final" }, 80_000);
  assert.equal(lockTime(event, 80_000), 60_000, "moving on to the final keeps it");

  await applyAction({ type: "startBuild", minutes: 10 }, 100_000);
  event = await applyAction({ type: "lock" }, 130_000);
  event = await applyAction({ type: "lock" }, 140_000);
  assert.equal(event.lockedAt, 130_000, "an early Lock clicked twice keeps the first click");
  await applyAction({ type: "reset" }, 0);
});

test("after Extend and a new lock, the newer save counts (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Extended", ["A"]);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  await saveConfig(team.id, withBluff(0.1), 30 * MIN);
  let event = await applyAction({ type: "lock" }, 40 * MIN);
  assert.equal((await playing(team.id, lockTime(event, 41 * MIN)))?.config.bluff, 0.1);

  event = await applyAction({ type: "extend", minutes: 5 }, 41 * MIN);
  assert.equal(lockTime(event, 42 * MIN), null, "building again");
  await saveConfig(team.id, withBluff(0.2), 43 * MIN);
  event = await applyAction({ type: "lock" }, 44 * MIN);
  assert.equal((await playing(team.id, lockTime(event, 45 * MIN)))?.config.bluff, 0.2);
  await applyAction({ type: "reset" }, 0);
});
