import type { TeamConfig } from "@/lib/bot/teamConfig";
import { redis } from "./store";

// Every save is a new version. Teammates on two laptops both push versions; the latest one wins,
// and the other laptop sees "your teammate saved v8" when it polls. Once locked, the final reads the lock snapshot (lockSnapshot.ts).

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

/** The newest version saved at or before `time`: what the team had when the event locked. */
export async function configAt(team: string, time: number): Promise<ConfigVersion | null> {
  const [rawVersions] = await redis(["LRANGE", listKey(team), 0, -1]);
  const versions = ((rawVersions ?? []) as unknown[]).map((raw) => JSON.parse(String(raw)) as ConfigVersion); // newest first
  return versions.find((version) => version.savedAt <= time) ?? null;
}

export async function latestMeta(team: string): Promise<VersionMeta | null> {
  const latest = await latestConfig(team);
  return latest ? { v: latest.v, savedAt: latest.savedAt } : null;
}

/** `now` is for tests. Otherwise the time is taken after the version number, as close to the write as possible. */
export async function saveConfig(team: string, config: TeamConfig, now?: number): Promise<VersionMeta> {
  const [v] = await redis(["INCR", counterKey(team)]);
  const version: ConfigVersion = { v: Number(v), savedAt: now ?? Date.now(), config };
  await redis(["LPUSH", listKey(team), JSON.stringify(version)], ["LTRIM", listKey(team), 0, KEEP_VERSIONS - 1]);
  return { v: version.v, savedAt: version.savedAt };
}
