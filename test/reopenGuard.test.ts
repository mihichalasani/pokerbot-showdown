import { test } from "node:test";
import assert from "node:assert/strict";
import { isLocked } from "../lib/event";
import { applyAction, type EventAction, getEvent } from "../lib/server/event";
import { finalMeta, saveFinal } from "../lib/server/final";
import { REOPEN_REFUSED, runGmAction } from "../lib/server/gmAction";

const MIN = 60_000;
const NOW = 100 * MIN;

async function lockedWithFinal() {
  await applyAction({ type: "reset" }, 0);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  await applyAction({ type: "lock" }, 30 * MIN);
  await saveFinal({ seed: "1", at: 1, games: 2, engine: "test", teams: [], game: 0, seats: [] }, [], []);
}

const REOPENERS: EventAction[] = [
  { type: "startBuild", minutes: 60 },
  { type: "extend", minutes: 5 },
  { type: "phase", phase: "setup" },
  { type: "phase", phase: "learn" },
];

test("after the lock, every action that reopens saving is refused without reopen, and nothing changes", async () => {
  for (const action of REOPENERS) {
    await lockedWithFinal();
    const before = await getEvent();
    assert.deepEqual(await runGmAction(action, false, NOW), { refused: REOPEN_REFUSED }, action.type);
    assert.deepEqual(await getEvent(), before, `${action.type} changed the event`);
    assert.ok(await finalMeta(), `${action.type} cleared the final`);
  }
});

test("with reopen, the action runs, saving reopens and the old final is thrown away", async () => {
  for (const action of REOPENERS) {
    await lockedWithFinal();
    const result = await runGmAction(action, true, NOW);
    assert.ok("event" in result, action.type);
    assert.equal(isLocked(await getEvent(), NOW), false, action.type);
    assert.equal(await finalMeta(), null, `${action.type} kept the final`);
  }
});

test("actions that keep bots locked need no reopen and keep the final", async () => {
  // Back to Build after the clock ran out is still locked, so it isn't a reopen.
  const stayLocked: EventAction[] = [{ type: "lock" }, { type: "phase", phase: "final" }, { type: "phase", phase: "results" }, { type: "phase", phase: "build" }];
  for (const action of stayLocked) {
    await lockedWithFinal();
    assert.ok("event" in (await runGmAction(action, false, NOW)), action.type);
    assert.ok(await finalMeta(), action.type);
  }
});

test("before the lock nothing is refused; once the clock runs out it is", async () => {
  await applyAction({ type: "reset" }, 0);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  assert.ok("event" in (await runGmAction({ type: "extend", minutes: 5 }, false, 30 * MIN)));
  // The clock ran out but the GM page hadn't noticed: still refused without reopen.
  assert.deepEqual(await runGmAction({ type: "extend", minutes: 5 }, false, 66 * MIN), { refused: REOPEN_REFUSED });
  await applyAction({ type: "reset" }, 0);
});
