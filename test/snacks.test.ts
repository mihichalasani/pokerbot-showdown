import { test } from "node:test";
import assert from "node:assert/strict";
import { GET as download, POST as upload } from "../app/api/gm/backup/route";
import { type Backup, backupProblem } from "../lib/server/backup";
import { applyAction } from "../lib/server/event";
import { publicEvent, refreshSnapshot } from "../lib/server/snapshot";
import { getSnack, setSnack, snackKey } from "../lib/server/snacks";
import { redis } from "../lib/server/store";
import { addTeam, listTeams, removeTeam } from "../lib/server/teams";
import { type Look, parseLook } from "../lib/snackLook";

const TACO: Look = { snack: "taco", flavor: 2, face: "shades", hat: "cowboy", extra: "cards" };
const request = (method: string, body?: unknown) =>
  new Request("http://test/api/gm/backup", { method, headers: { "x-gm-key": "gm", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

async function wipe() {
  for (const team of await listTeams()) await removeTeam(team.id);
  await applyAction({ type: "reset" }, 0);
}

test("a snack pick must be one the picker offers, and nothing else rides along", () => {
  assert.deepEqual(parseLook({ ...TACO, extraField: "x" }), TACO);
  assert.equal(parseLook({ ...TACO, snack: "pizza" }), null);
  assert.equal(parseLook({ ...TACO, flavor: 3 }), null);
  assert.equal(parseLook({ ...TACO, hat: undefined }), null);
  assert.equal(parseLook("taco"), null);
});

test("a team has no snack until it picks, and the projector gets the pick (memory store)", async () => {
  await wipe();
  const team = await addTeam("Snack A", ["Ana"]);
  assert.equal(await getSnack(team.id), null);
  assert.equal((await publicEvent()).teams[0].look, undefined);
  assert.equal(await setSnack(team.id, { ...TACO, snack: "pizza" }), null);
  await setSnack(team.id, TACO);
  await refreshSnapshot();
  assert.deepEqual(await getSnack(team.id), TACO);
  assert.deepEqual((await publicEvent()).teams[0].look, TACO);
});

test("the snack lives in its own key: the bot's keys never hold it, and removing a team removes it", async () => {
  await wipe();
  const team = await addTeam("Snack B", ["Bo"]);
  await setSnack(team.id, TACO);
  assert.equal(snackKey(team.id), `pbs:snack:${team.id}`);
  await removeTeam(team.id);
  assert.deepEqual(await redis(["GET", snackKey(team.id)]), [null]);
});

test("backup carries picked snacks, and older backups without them still import", async () => {
  await wipe();
  const picked = await addTeam("Snack C", ["Cy"]);
  const unpicked = await addTeam("Snack D", ["Di"]);
  await setSnack(picked.id, TACO);
  const file = (await (await download(request("GET"))).json()) as Backup;
  assert.deepEqual(file.teams.find((entry) => entry.team.id === picked.id)?.snack, TACO);
  assert.equal(file.teams.find((entry) => entry.team.id === unpicked.id)?.snack, undefined);

  await wipe();
  assert.equal((await upload(request("POST", file))).status, 200);
  assert.deepEqual(await getSnack(picked.id), TACO);
  assert.equal(await getSnack(unpicked.id), null);

  const older = { ...file, teams: file.teams.map((entry) => Object.fromEntries(Object.entries(entry).filter(([field]) => field !== "snack"))) };
  assert.equal(backupProblem(older), null);
  const damaged = { ...file, teams: file.teams.map((entry) => ({ ...entry, snack: { snack: "pizza" } })) };
  assert.match(backupProblem(damaged) ?? "", /snack in the backup is damaged/);
});
