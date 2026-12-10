import { test } from "node:test";
import assert from "node:assert/strict";
import { GET as gmConfigs } from "../app/api/gm/configs/route";
import type { ChartConfig } from "../lib/bot/chartConfig";
import { STARTER_CHART } from "../lib/bot/chartStarter";
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { isChart } from "../lib/bot/teamConfig";
import { INITIAL_EVENT, lockTime } from "../lib/event";
import { latestConfig, saveConfig } from "../lib/server/configs";
import { applyAction, EVENT_KEY } from "../lib/server/event";
import { redis } from "../lib/server/store";
import { addTeam } from "../lib/server/teams";

const MIN = 60_000;
const withBluff = (bluff: number): BotConfig => ({ ...STARTER_CONFIG, bluff });
const withShortStack = (shortStackBB: ChartConfig["shortStackBB"]): ChartConfig => ({ ...STARTER_CHART, shortStackBB });

/** The bluff setting of a team's latest v1 save. */
async function savedBluff(team: string): Promise<number | undefined> {
  const config = (await latestConfig(team))?.config;
  return config && !isChart(config) ? config.bluff : undefined;
}

/** What the final would play for one team, as the projector laptop asks for it, with v2 on. */
async function finalConfigWithV2(team: string): Promise<unknown> {
  process.env.V2_ENABLED = "true";
  try {
    const response = await gmConfigs(new Request("http://test/api/gm/configs", { headers: { "x-gm-key": "gm" } }));
    const { teams } = (await response.json()) as { teams: { id: string; config: unknown }[] };
    return teams.find((entry) => entry.id === team)?.config;
  } finally {
    delete process.env.V2_ENABLED;
  }
}
const building = { ...INITIAL_EVENT, phase: "build" as const, buildStartedAt: 0, buildEndsAt: 60 * MIN };

test("lock time: the GM's lock, or the end of the clock, or none while building", () => {
  assert.equal(lockTime(building, 30 * MIN), null);
  assert.equal(lockTime(building, 61 * MIN), 60 * MIN, "the clock ran out, lockedAt stays null");
  assert.equal(lockTime({ ...building, phase: "locked", lockedAt: 45 * MIN, buildEndsAt: 45 * MIN }, 50 * MIN), 45 * MIN);
  assert.equal(lockTime(INITIAL_EVENT, 0), null, "never built, never locked");
});

test("the event JSON has the exact shape the Redis save script reads", () => {
  // The Lua copy of isLocked matches '"phase":"<word>"' and '"buildEndsAt":<digits>'.
  const locked = JSON.stringify({ ...building, phase: "locked", lockedAt: 45 * MIN });
  assert.match(locked, /"phase":"locked"/);
  assert.match(JSON.stringify(building), /"buildEndsAt":3600000[,}]/);
  assert.doesNotMatch(JSON.stringify(INITIAL_EVENT), /"buildEndsAt":\d/, "null end time: the script treats it as no clock");
});

test("an event locked before this change, with no other lock record, still refuses saves (memory store)", async () => {
  const team = await addTeam("Upgraded", ["A"]);
  await redis(["SET", EVENT_KEY, JSON.stringify({ ...building, phase: "locked", lockedAt: 45 * MIN, buildEndsAt: 45 * MIN })]);
  assert.equal(await saveConfig(team.id, withBluff(0.2), 46 * MIN), null);
  await applyAction({ type: "reset" }, 0);
});

test("once locked, a save is refused whatever time it was stamped with (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Locked out", ["A"]);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  assert.equal((await saveConfig(team.id, withBluff(0.1), 80))?.v, 1);
  await applyAction({ type: "lock" }, 100);
  assert.equal(await saveConfig(team.id, withBluff(0.2), 99), null, "stamped before the lock, committed after it");
  assert.equal(await saveConfig(team.id, withBluff(0.3), 101), null);
  assert.equal(await savedBluff(team.id), 0.1, "the final plays the last save committed before the lock");
  assert.equal(await savedBluff(team.id), 0.1, "and every re-run agrees");
  await applyAction({ type: "reset" }, 0);
});

test("when the clock runs out, saves stop at its end with no Lock click (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Out of time", ["A"]);
  await applyAction({ type: "startBuild", minutes: 1 }, 0);
  assert.equal((await saveConfig(team.id, withBluff(0.1), 59_999))?.v, 1);
  assert.equal(await saveConfig(team.id, withBluff(0.2), 60_000), null);
  assert.equal(await savedBluff(team.id), 0.1);
  await applyAction({ type: "reset" }, 0);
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
  await applyAction({ type: "lock" }, 130_000);
  event = await applyAction({ type: "lock" }, 140_000);
  assert.equal(event.lockedAt, 130_000, "an early Lock clicked twice keeps the first click");
  await applyAction({ type: "reset" }, 0);
});

test("Extend reopens saves, and the next lock freezes the newer one (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Extended", ["A"]);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  await saveConfig(team.id, withBluff(0.1), 30 * MIN);
  await applyAction({ type: "lock" }, 40 * MIN);
  assert.equal(await saveConfig(team.id, withBluff(0.2), 41 * MIN), null);

  await applyAction({ type: "extend", minutes: 5 }, 41 * MIN);
  assert.equal((await saveConfig(team.id, withBluff(0.2), 43 * MIN))?.v, 2);
  await applyAction({ type: "lock" }, 44 * MIN);
  assert.equal(await saveConfig(team.id, withBluff(0.3), 45 * MIN), null);
  assert.equal(await savedBluff(team.id), 0.2);
  await applyAction({ type: "reset" }, 0);
});

test("a chart bot saved after the lock is refused, and the final plays the chart saved before it (memory store)", async () => {
  await applyAction({ type: "reset" }, 0);
  const team = await addTeam("Chart team", ["A"]);
  await applyAction({ type: "startBuild", minutes: 60 }, 0);
  assert.equal((await saveConfig(team.id, withShortStack(15), 30 * MIN))?.v, 1);
  await applyAction({ type: "lock" }, 40 * MIN);
  assert.equal(await saveConfig(team.id, withShortStack(20), 39 * MIN), null, "stamped before the lock, committed after it");
  assert.equal(await saveConfig(team.id, withShortStack(20), 41 * MIN), null);
  assert.deepEqual(await finalConfigWithV2(team.id), JSON.parse(JSON.stringify(withShortStack(15))));
  await applyAction({ type: "reset" }, 0);
});
