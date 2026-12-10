import { test } from "node:test";
import assert from "node:assert/strict";
import { GET as getEvent } from "../app/api/event/route";
import { POST as eventAction } from "../app/api/gm/event/route";
import { POST as uploadFinal } from "../app/api/gm/final/route";
import { POST as saveScrimmage } from "../app/api/gm/scrimmage/route";
import { DELETE as deleteTeam, POST as addTeam } from "../app/api/gm/teams/route";
import type { PublicEvent } from "../lib/event";
import { checkpointsFrom } from "../lib/finalTotals";
import { getEvent as readEvent } from "../lib/server/event";
import { finalMeta } from "../lib/server/final";
import { latestScrimmage } from "../lib/server/scrimmage";
import { WRITE_IF_NEWEST } from "../lib/server/snapshot";
import { commandsSent, redis, runScript } from "../lib/server/store";
import { listTeams } from "../lib/server/teams";

const gm = (method: string, url: string, body?: unknown) =>
  new Request(`http://test${url}`, { method, headers: { "x-gm-key": "gm", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

const polled = async () => (await (await getEvent()).json()) as PublicEvent;

/** /api/event must say exactly what the parts say right now. */
async function assertMatchesParts(label: string) {
  const shown = await polled();
  const [event, teams, scrimmage, final] = await Promise.all([readEvent(), listTeams(), latestScrimmage(), finalMeta()]);
  assert.deepEqual(shown.event, event, `${label}: event`);
  assert.deepEqual(shown.teams, teams.map((t) => ({ id: t.id, name: t.name, color: t.color })), `${label}: teams`);
  assert.deepEqual(shown.scrimmage, scrimmage, `${label}: scrimmage`);
  assert.equal(shown.finalAt, final?.at ?? null, `${label}: final`);
  assert.equal(shown.finalReady, final !== null, `${label}: final ready`);
}

test("/api/event matches the parts after every kind of change (memory store)", async () => {
  await eventAction(gm("POST", "/api/gm/event", { type: "reset" }));
  await assertMatchesParts("after reset");

  const added = await (await addTeam(gm("POST", "/api/gm/teams", { name: "Snapshot A", members: ["A"] }))).json();
  await addTeam(gm("POST", "/api/gm/teams", { name: "Snapshot B", members: ["B"] }));
  await assertMatchesParts("team added");

  await eventAction(gm("POST", "/api/gm/event", { type: "startBuild", minutes: 60 }));
  await assertMatchesParts("build started");

  const standings = [{ id: added.team.id, name: "Snapshot A", color: "#000", wins: 3, avgFinish: 1.5 }];
  await saveScrimmage(gm("POST", "/api/gm/scrimmage", { games: 10, standings }));
  await assertMatchesParts("scrimmage saved");

  await eventAction(gm("POST", "/api/gm/event", { type: "lock" }));
  await assertMatchesParts("locked");

  const teams = (await listTeams()).map((t) => ({ id: t.id, name: t.name, color: t.color, v: 0, hash: 0 }));
  const places = teams.map((_, i) => Array.from({ length: 200 }, (_, game) => ((game + i) % teams.length) + 1));
  const uploaded = await uploadFinal(gm("POST", "/api/gm/final", { seed: "s", games: 200, teams, checkpoints: checkpointsFrom(places), game: 0, seats: teams.map((_, i) => i), logs: [] }));
  assert.equal(uploaded.status, 200);
  await assertMatchesParts("final uploaded");

  await eventAction(gm("POST", "/api/gm/event", { type: "phase", phase: "results" }));
  await assertMatchesParts("phase change");

  await deleteTeam(gm("DELETE", `/api/gm/teams?id=${added.team.id}`));
  await assertMatchesParts("team removed");

  await eventAction(gm("POST", "/api/gm/event", { type: "reset" }));
  await assertMatchesParts("reset clears the scrimmage and the final");
});

test("a poll costs one Redis command", async () => {
  await polled();
  const before = commandsSent.count;
  await polled();
  assert.equal(commandsSent.count - before, 1);
});

test("a rebuild that started earlier can't overwrite a newer snapshot", async () => {
  const keys = ["test:snapshot", "test:snapshot:written"];
  const stored = async () => (await redis(["GET", keys[0]]))[0];

  assert.equal(await runScript(WRITE_IF_NEWEST, keys, ['{"rebuild":2}', 2]), 1);
  assert.equal(await runScript(WRITE_IF_NEWEST, keys, ['{"rebuild":1}', 1]), 0, "rebuild 1 finished after rebuild 2");
  assert.equal(await stored(), '{"rebuild":2}');

  assert.equal(await runScript(WRITE_IF_NEWEST, keys, ['{"rebuild":3}', 3]), 1);
  assert.equal(await stored(), '{"rebuild":3}');
});
