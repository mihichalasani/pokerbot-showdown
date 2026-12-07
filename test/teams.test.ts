import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { latestMeta, saveConfig } from "../lib/server/configs";
import { getProgress, markDone } from "../lib/server/progress";
import { addTeam, getTeam, removeTeam } from "../lib/server/teams";

test("deleting a team also deletes its saves and lesson progress (memory store)", async () => {
  const team = await addTeam("Gone soon", ["A", "B"]);
  await saveConfig(team.id, STARTER_CONFIG);
  await markDone(team.id, 1);
  assert.equal((await latestMeta(team.id))?.v, 1);

  assert.equal(await removeTeam(team.id), true);
  assert.equal(await getTeam(team.id), null);
  assert.equal(await latestMeta(team.id), null);
  assert.deepEqual(await getProgress(team.id), []);
  assert.equal(await removeTeam(team.id), false);
});
