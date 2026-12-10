import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as claim } from "../app/api/gm/scrimmage/claim/route";
import { applyAction } from "../lib/server/event";
import { clearScrimmages } from "../lib/server/scrimmage";
import { claimScrimmageSlot } from "../lib/server/scrimmageClaim";

const ask = (slot: unknown, key = "gm") =>
  claim(new Request("http://test/api/gm/scrimmage/claim", { method: "POST", headers: { "x-gm-key": key, "content-type": "application/json" }, body: JSON.stringify({ slot }) }));

test("two screens asking for the same slot: the first runs it, the second skips", async () => {
  await clearScrimmages();
  assert.equal(await claimScrimmageSlot(1_000, 1), true);
  assert.equal(await claimScrimmageSlot(1_000, 1), false);
  assert.equal(await claimScrimmageSlot(1_000, 1), false);
  assert.equal(await claimScrimmageSlot(1_000, 2), true, "the next slot is free again");
  assert.equal(await claimScrimmageSlot(1_000, 2), false);
});

test("a new build, a reset or an import starts the slots over", async () => {
  await clearScrimmages();
  assert.equal(await claimScrimmageSlot(1_000, 1), true);
  assert.equal(await claimScrimmageSlot(2_000, 1), true, "a restarted build has its own slots");
  await clearScrimmages(); // what reset and import do
  assert.equal(await claimScrimmageSlot(2_000, 1), true);
});

test("the claim route: GM only, needs a build and a real slot, and says who got it", async () => {
  await clearScrimmages();
  await applyAction({ type: "reset" }, 0);
  assert.equal((await ask(1, "wrong")).status, 401);
  assert.equal((await ask(1)).status, 400, "no build yet");
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  assert.equal((await ask(0)).status, 400);
  assert.equal((await ask("one")).status, 400);
  assert.deepEqual(await (await ask(1)).json(), { claimed: true });
  assert.deepEqual(await (await ask(1)).json(), { claimed: false });
  await applyAction({ type: "reset" }, 0);
});
