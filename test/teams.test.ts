import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { latestMeta, saveConfig } from "../lib/server/configs";
import { getProgress, markDone } from "../lib/server/progress";
import { addTeam, getTeam, nextColor, removeTeam, TeamNameTaken } from "../lib/server/teams";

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

test("a new team gets the first color nobody has, and reuses the least-used once all are taken", async () => {
  const first = await addTeam("Color one", []);
  const second = await addTeam("Color two", []);
  await removeTeam(first.id);
  // The first team's color is free again, so the next team gets it rather than a repeat of a later one.
  const third = await addTeam("Color three", []);
  assert.equal(third.color, first.color);
  assert.notEqual(third.color, second.color);
  // Twelve teams get twelve different colors; a 13th repeats the first, a 14th the second.
  const used: string[] = [];
  for (let team = 0; team < 12; team++) used.push(nextColor(used));
  assert.equal(new Set(used).size, 12);
  assert.equal(nextColor(used), used[0]);
  assert.equal(nextColor([...used, used[0]]), used[1]);
  await removeTeam(second.id);
  await removeTeam(third.id);
});

test("a team name already in use is refused, whatever the capitalization or spacing", async () => {
  const team = await addTeam("Ace Bots", []);
  await assert.rejects(addTeam("  ace bots ", []), TeamNameTaken);
  await assert.rejects(addTeam("ACE BOTS", []), /already a team called Ace Bots/);
  await removeTeam(team.id);
  const again = await addTeam("Ace Bots", []);
  await removeTeam(again.id);
});
