import { type Look, parseLook } from "@/lib/snackLook";
import { redis } from "./store";

// Each team's picked Snack Squad look, one key per team, kept apart from its bot on purpose (Jerome,
// Dec 10): bot saving, the lock, the final and the bot backup never read or write these keys.
// Cosmetic, so it can change at any time, even after the lock. No key means the team hasn't picked.

export const snackKey = (team: string) => `pbs:snack:${team}`;

export async function getSnack(team: string): Promise<Look | null> {
  const [raw] = await redis(["GET", snackKey(team)]);
  return raw ? parseLook(JSON.parse(String(raw))) : null;
}

/** Every listed team's pick (null if none), in one Redis command. */
export async function getSnacks(teams: string[]): Promise<(Look | null)[]> {
  if (teams.length === 0) return [];
  const [raw] = await redis(["MGET", ...teams.map(snackKey)]);
  return (raw as (string | null)[]).map((value) => (value ? parseLook(JSON.parse(value)) : null));
}

/** Save a pick. Returns null if it isn't a valid look. */
export async function setSnack(team: string, input: unknown): Promise<Look | null> {
  const look = parseLook(input);
  if (!look) return null;
  await redis(["SET", snackKey(team), JSON.stringify(look)]);
  return look;
}

export async function clearSnack(team: string): Promise<void> {
  await redis(["DEL", snackKey(team)]);
}
