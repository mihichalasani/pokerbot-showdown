import { test } from "node:test";
import assert from "node:assert/strict";
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { INITIAL_EVENT, lockTime } from "../lib/event";
import { configForRun, saveConfig } from "../lib/server/configs";
import { applyAction } from "../lib/server/event";
import { addTeam } from "../lib/server/teams";

const MIN = 60_000;
const withBluff = (bluff: number): BotConfig => ({ ...STARTER_CONFIG, bluff });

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

  assert.equal((await configForRun(team.id, null))?.config.bluff, 0.3, "unlocked: the latest save");
  assert.equal((await configForRun(team.id, 20 * MIN))?.v, 2, "a save at the lock time itself counts");
  assert.equal((await configForRun(team.id, 20 * MIN))?.config.bluff, 0.2);
  assert.equal(await configForRun(team.id, 5 * MIN), null, "nothing saved by the lock: the final uses the starter");
});

test("after Extend and a new lock, the newer save counts (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Extended", ["A"]);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  await saveConfig(team.id, withBluff(0.1), 30 * MIN);
  let event = await applyAction({ type: "lock" }, 40 * MIN);
  assert.equal((await configForRun(team.id, lockTime(event, 41 * MIN)))?.config.bluff, 0.1);

  event = await applyAction({ type: "extend", minutes: 5 }, 41 * MIN);
  assert.equal(lockTime(event, 42 * MIN), null, "building again");
  await saveConfig(team.id, withBluff(0.2), 43 * MIN);
  event = await applyAction({ type: "lock" }, 44 * MIN);
  assert.equal((await configForRun(team.id, lockTime(event, 45 * MIN)))?.config.bluff, 0.2);
  await applyAction({ type: "reset" }, 0);
});
