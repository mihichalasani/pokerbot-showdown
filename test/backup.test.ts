import { test } from "node:test";
import assert from "node:assert/strict";
import { GET as download, POST as upload } from "../app/api/gm/backup/route";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { STARTER_CONFIG } from "../lib/bot/config";
import { isLocked } from "../lib/event";
import { type Backup, exportBackup } from "../lib/server/backup";
import { exportVersions, saveConfig } from "../lib/server/configs";
import { applyAction, getEvent } from "../lib/server/event";
import { markDone } from "../lib/server/progress";
import { addTeam, listTeams, removeTeam, teamByCode } from "../lib/server/teams";

const request = (method: string, body?: unknown, key = "gm") =>
  new Request("http://test/api/gm/backup", { method, headers: { "x-gm-key": key, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

/** Everything a backup must carry, without the export time. */
async function serverState() {
  const { exportedAt: _, ...rest } = await exportBackup();
  return rest;
}

async function wipe() {
  for (const team of await listTeams()) await removeTeam(team.id);
  await applyAction({ type: "reset" }, 0);
}

test("export, wipe, import: same teams, codes, bots, lessons and locked event (memory store)", async () => {
  await wipe();
  const first = await addTeam("Backup A", ["Ana", "Bo"]);
  const second = await addTeam("Backup B", ["Cy"]);
  await saveConfig(first.id, STARTER_CONFIG);
  await saveConfig(first.id, { ...STARTER_CONFIG, bluff: 0.3 });
  await saveConfig(second.id, STARTER_CONFIG);
  await saveConfig(second.id, { ...STARTER_CHART, shortStackBB: 20 });
  await markDone(first.id, 1);
  await applyAction({ type: "startBuild", minutes: 60 }, 1_000);
  await applyAction({ type: "lock" }, 30 * 60_000);
  const before = await serverState();

  const file = (await (await download(request("GET"))).json()) as Backup;
  await wipe();
  await addTeam("Stray team on the backup laptop", []);

  const imported = await upload(request("POST", file));
  assert.equal(imported.status, 200);
  assert.deepEqual(await serverState(), before);
  assert.equal((await teamByCode(first.code))?.id, first.id, "teams log in with the same join codes");
  assert.ok(isLocked(await getEvent(), Date.now()), "a locked event stays locked");
  assert.equal((await exportVersions(first.id)).versions[0].v, 2, "version numbers carry over");
  assert.deepEqual((await exportVersions(second.id)).versions[0].config, { ...STARTER_CHART, shortStackBB: 20 }, "a chart bot comes back as the same chart");

  await upload(request("POST", file));
  assert.deepEqual(await serverState(), before, "importing the same file twice gives the same state");

  await wipe();
});

test("only the GM can export or import, and bad files are refused with a reason", async () => {
  assert.equal((await download(request("GET", undefined, "wrong"))).status, 401);
  assert.equal((await upload(request("POST", {}, "wrong"))).status, 401);
  const notBackup = await upload(request("POST", { hello: 1 }));
  assert.equal(notBackup.status, 400);
  assert.match((await notBackup.json()).error, /isn't a Pokerbot Showdown backup/);
  const backup = await exportBackup();
  const duplicate = { ...backup, teams: [
    { team: { id: "a", name: "A", members: [], code: "AAAAAA", color: "#000", createdAt: 0 }, counter: 0, versions: [], lessons: {} },
    { team: { id: "b", name: "B", members: [], code: "AAAAAA", color: "#000", createdAt: 0 }, counter: 0, versions: [], lessons: {} },
  ] };
  assert.match((await (await upload(request("POST", duplicate))).json()).error, /share the join code/);
});
