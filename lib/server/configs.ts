import type { TeamConfig } from "@/lib/bot/teamConfig";
import { EVENT_KEY } from "./event";
import { SAVE_IF_OPEN } from "./saveGate";
import { redis, runScript } from "./store";

// Every save is a new version. Teammates on two laptops both push versions; the latest one wins,
// and the other laptop sees "your teammate saved v8" when it polls. Saves go through the save gate
// (saveGate.ts), so once locked no save lands and the latest version is what the final plays.

export interface ConfigVersion {
  v: number;
  savedAt: number;
  config: TeamConfig;
}
export type VersionMeta = Omit<ConfigVersion, "config">;

/** Old versions are only kept for undo-style recovery, so cap them. */
const KEEP_VERSIONS = 50;
const listKey = (team: string) => `pbs:cfg:${team}`;   // list, newest first
const counterKey = (team: string) => `pbs:cfgv:${team}`;
/** Every key holding a team's saves, for deleting the team. */
export const configKeys = (team: string) => [listKey(team), counterKey(team)];

export async function latestConfig(team: string): Promise<ConfigVersion | null> {
  const [raw] = await redis(["LINDEX", listKey(team), 0]);
  return raw ? (JSON.parse(String(raw)) as ConfigVersion) : null;
}

export async function latestMeta(team: string): Promise<VersionMeta | null> {
  const latest = await latestConfig(team);
  return latest ? { v: latest.v, savedAt: latest.savedAt } : null;
}

/**
 * Save a new version, or return null if bots are locked. The lock check and the write are one Redis step.
 * `testClock` sets the save time in the memory store, for tests; Redis always uses its own clock.
 */
export async function saveConfig(team: string, config: TeamConfig, testClock?: number): Promise<VersionMeta | null> {
  const result = await runScript(SAVE_IF_OPEN, [EVENT_KEY, counterKey(team), listKey(team)], [JSON.stringify(config), KEEP_VERSIONS, testClock ?? ""]);
  if (!result) return null;
  const [v, savedAt] = (result as unknown[]).map(Number);
  return { v, savedAt };
}

/** Every kept version, newest first, and the counter, for the backup file. */
export async function exportVersions(team: string): Promise<{ counter: number; versions: ConfigVersion[] }> {
  const [counter, raw] = await redis(["GET", counterKey(team)], ["LRANGE", listKey(team), 0, -1]);
  return { counter: Number(counter ?? 0), versions: ((raw ?? []) as string[]).map((j) => JSON.parse(j) as ConfigVersion) };
}

/** The commands that set a team's versions to a backup's (newest first), keeping the version numbers. */
export function restoreVersionCommands(team: string, counter: number, versions: ConfigVersion[]): (string | number)[][] {
  const oldestFirst = [...versions].slice(0, KEEP_VERSIONS).reverse();
  return [
    ...configKeys(team).map((key) => ["DEL", key]),
    ["SET", counterKey(team), counter],
    ...oldestFirst.map((version) => ["LPUSH", listKey(team), JSON.stringify(version)]),
  ];
}
