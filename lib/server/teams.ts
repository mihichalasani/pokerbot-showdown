import { randomInt, randomUUID } from "node:crypto";
import { configKeys } from "./configs";
import { progressKey } from "./progress";
import { snackKey } from "./snacks";
import { pairs, redis } from "./store";

export interface Team {
  id: string;
  name: string;
  members: string[];
  code: string;   // join code, shown to the team on a slip of paper
  color: string;  // robot face color
  createdAt: number;
}

const TEAMS = "pbs:teams"; // hash: id -> Team JSON
const CODES = "pbs:codes"; // hash: code -> id

/** No 0/O or 1/I/L, so a code read off paper can't be mistyped. */
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;
export const MAX_NAME = 40;
export const MAX_MEMBERS = 3;

/** One color per team, so the room can follow its bot on the projector. */
export const COLORS = ["#ffc93c", "#ff5a36", "#8b7cf6", "#31c48d", "#ff8fb1", "#5fb4ff", "#ffa94d", "#2ec4b6", "#c77dff", "#9aa1b9", "#f4a261", "#90be6d"];

export async function listTeams(): Promise<Team[]> {
  const [raw] = await redis(["HGETALL", TEAMS]);
  return [...pairs(raw).values()].map((j) => JSON.parse(j) as Team).sort((a, b) => a.createdAt - b.createdAt);
}

export async function getTeam(id: string): Promise<Team | null> {
  const [raw] = await redis(["HGET", TEAMS, id]);
  return raw ? (JSON.parse(String(raw)) as Team) : null;
}

export async function teamByCode(code: string): Promise<Team | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== CODE_LENGTH) return null;
  const [id] = await redis(["HGET", CODES, clean]);
  return id ? getTeam(String(id)) : null;
}

/** Names match whatever the capitalization or spacing, so "Ace Bots" and "ace bots " count as one. */
const sameName = (one: string, other: string) => one.trim().toLowerCase() === other.trim().toLowerCase();

/** The color fewest teams have, earliest in the list on a tie: the first unused one while any is left. */
export function nextColor(used: string[]): string {
  const count = (color: string) => used.filter((taken) => taken === color).length;
  return COLORS.reduce((best, color) => (count(color) < count(best) ? color : best));
}

/** Thrown by addTeam when another team has the name already. The message is written for the GM. */
export class TeamNameTaken extends Error {
  constructor(existingName: string) {
    super(`There's already a team called ${existingName}.`);
  }
}

/** Add a team. Names are unique (Jerome, Dec 10), so a name already in use throws TeamNameTaken. */
export async function addTeam(name: string, members: string[]): Promise<Team> {
  const existing = await listTeams();
  const cleanName = name.trim().slice(0, MAX_NAME);
  const clash = existing.find((other) => sameName(other.name, cleanName));
  if (clash) throw new TeamNameTaken(clash.name);
  const taken = new Set(existing.map((t) => t.code));
  let code = "";
  do code = Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
  while (taken.has(code));
  const team: Team = {
    id: randomUUID().slice(0, 8),
    name: cleanName,
    members: members.map((m) => m.trim().slice(0, MAX_NAME)).filter(Boolean).slice(0, MAX_MEMBERS),
    code,
    color: nextColor(existing.map((other) => other.color)),
    createdAt: Date.now(),
  };
  await redis(["HSET", TEAMS, team.id, JSON.stringify(team)], ["HSET", CODES, code, team.id]);
  return team;
}

/** Every key of a team's own: its saves, lesson progress and snack. */
export const teamKeys = (id: string) => [...configKeys(id), progressKey(id), snackKey(id)];
/** The two hashes listing every team, for replacing the whole roster at once. */
export const ROSTER_KEYS = [TEAMS, CODES];

export async function removeTeam(id: string): Promise<boolean> {
  const team = await getTeam(id);
  if (!team) return false;
  // Its saves, lesson progress and snack go too, so a deleted team leaves nothing behind.
  await redis(["HDEL", TEAMS, id], ["HDEL", CODES, team.code], ...teamKeys(id).map((k) => ["DEL", k]));
  return true;
}

/** The commands that put a team back exactly as a backup has it, join code included. */
export const restoreTeamCommands = (team: Team) => [["HSET", TEAMS, team.id, JSON.stringify(team)], ["HSET", CODES, team.code, team.id]];
