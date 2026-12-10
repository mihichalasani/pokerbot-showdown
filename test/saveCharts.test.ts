import assert from "node:assert/strict";
import { test } from "node:test";
import { GET as gmConfigs } from "../app/api/gm/configs/route";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { STARTER_CONFIG } from "../lib/bot/config";
import { parseTeamConfig } from "../lib/bot/teamConfig";
import { latestConfig, saveConfig } from "../lib/server/configs";
import { addTeam, removeTeam } from "../lib/server/teams";

const asSent = (config: unknown) => JSON.parse(JSON.stringify(config));

async function savedTeams(v2: "true" | undefined) {
  if (v2) process.env.V2_ENABLED = v2;
  else delete process.env.V2_ENABLED;
  try {
    const response = await gmConfigs(new Request("http://test/api/gm/configs", { headers: { "x-gm-key": "gm" } }));
    return (await response.json()).teams as { id: string; v: number; config: unknown }[];
  } finally {
    delete process.env.V2_ENABLED;
  }
}

test("with v2 off, a chart is refused exactly as v1 refuses any bad config", () => {
  const { errors } = parseTeamConfig(asSent(STARTER_CHART), false);
  assert.ok(errors.length > 0);
  assert.deepEqual(parseTeamConfig(asSent(STARTER_CONFIG), false), { config: STARTER_CONFIG, errors: [] });
});

test("with v2 on, a chart is checked as a chart", () => {
  assert.deepEqual(parseTeamConfig(asSent(STARTER_CHART), true), { config: STARTER_CHART, errors: [] });
  const broken = { ...asSent(STARTER_CHART), shortStackBB: 12 };
  assert.deepEqual(parseTeamConfig(broken, true).errors, ["shortStackBB must be one of 10, 15, 20"]);
});

test("a saved chart comes back unchanged (memory store)", async () => {
  const team = await addTeam("Chart savers", ["A"]);
  await saveConfig(team.id, STARTER_CHART);
  assert.deepEqual((await latestConfig(team.id))?.config, STARTER_CHART);
  await removeTeam(team.id);
});

test("a team that never saved plays the v1 starter with v2 off and the starter chart with v2 on", async () => {
  const team = await addTeam("Never saved", ["A"]);
  const off = (await savedTeams(undefined)).find((entry) => entry.id === team.id);
  const on = (await savedTeams("true")).find((entry) => entry.id === team.id);
  assert.deepEqual(off, { ...off, v: 0, config: asSent(STARTER_CONFIG) });
  assert.deepEqual(on, { ...on, v: 0, config: asSent(STARTER_CHART) });
  await removeTeam(team.id);
});
