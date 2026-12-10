import { parseTeamConfig } from "@/lib/bot/teamConfig";
import { type Look, parseLook } from "@/lib/snackLook";
import { type EventState, PHASES } from "@/lib/event";
import { type ConfigVersion, exportVersions, restoreVersionCommands } from "./configs";
import { getEvent, restoreEventCommand } from "./event";
import { finalKeys, finalMeta } from "./final";
import { progressKey } from "./progress";
import { refreshSnapshot } from "./snapshot";
import { SCRIMMAGE_KEYS } from "./scrimmage";
import { getSnacks, snackKey } from "./snacks";
import { pairs, redis, transaction } from "./store";
import { listTeams, restoreTeamCommands, ROSTER_KEYS, type Team, teamKeys } from "./teams";

// The backup file: every team, join code, saved bot version, lesson check mark, picked snack and the event state
// (phase, clock, lock). If the live site fails, the GM downloads it from /gm and imports it on the
// backup laptop, and the event carries on. Scrimmages and the final aren't kept: an import clears them, so re-run them there.

const FORMAT = "pokerbot-showdown-backup";
// A backup keeps every saved bot as it was, chart bots too, whatever the backup laptop's V2_ENABLED.
// What plays is still decided by the switch when the final asks for configs (fitToSwitch).
const CHARTS_ALLOWED = true;
const VERSION = 1;

interface TeamBackup {
  team: Team;
  counter: number;
  versions: ConfigVersion[];   // newest first
  lessons: Record<string, string>; // lesson -> time finished
  snack?: Look;                    // only if the team picked one; older backups have none
}

export interface Backup {
  format: typeof FORMAT;
  version: typeof VERSION;
  exportedAt: number;
  event: EventState;
  teams: TeamBackup[];
}

export async function exportBackup(now = Date.now()): Promise<Backup> {
  const [event, teams] = await Promise.all([getEvent(), listTeams()]);
  const snacks = await getSnacks(teams.map((team) => team.id));
  const backups = await Promise.all(teams.map(async (team, index) => {
    const [{ counter, versions }, [lessons]] = await Promise.all([exportVersions(team.id), redis(["HGETALL", progressKey(team.id)])]);
    const snack = snacks[index];
    return { team, counter, versions, lessons: Object.fromEntries(pairs(lessons)), ...(snack ? { snack } : {}) };
  }));
  return { format: FORMAT, version: VERSION, exportedAt: now, event, teams: backups };
}

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isTime = (value: unknown) => value === null || Number.isFinite(value);

/** A readable reason the file can't be imported, or null if it's a good backup. */
export function backupProblem(input: unknown): string | null {
  const backup = input as Backup | null;
  if (!backup || backup.format !== FORMAT) return "That isn't a Pokerbot Showdown backup file.";
  if (backup.version !== VERSION) return "That backup comes from a different version of the app.";
  const event = backup.event;
  if (!event || !PHASES.includes(event.phase) || !isTime(event.buildStartedAt) || !isTime(event.buildEndsAt) || !isTime(event.lockedAt)) {
    return "The backup's event state is damaged.";
  }
  if (!Array.isArray(backup.teams)) return "The backup's team list is damaged.";
  const codes = new Set<string>();
  for (const entry of backup.teams) {
    const team = entry?.team;
    if (!team || !isText(team.id) || !isText(team.name) || !isText(team.code) || !isText(team.color) || !Array.isArray(team.members)) {
      return "A team in the backup is damaged.";
    }
    if (codes.has(team.code)) return `Two teams in the backup share the join code ${team.code}.`;
    codes.add(team.code);
    const versionsOk = Number.isInteger(entry.counter) && Array.isArray(entry.versions) &&
      entry.versions.every((version) => Number.isInteger(version?.v) && Number.isFinite(version?.savedAt) && version.v <= entry.counter);
    if (!versionsOk || typeof entry.lessons !== "object" || entry.lessons === null) return `${team.name}'s saved bots in the backup are damaged.`;
    if (entry.snack !== undefined && !parseLook(entry.snack)) return `${team.name}'s snack in the backup is damaged.`;
  }
  return null;
}

/**
 * Each team's newest saves restored by an import (Jerome, Dec 10). The whole import goes to Redis as one
 * request, and Upstash refuses requests over 1 MB: 10 teams with all 50 saves of about 2.3 KB each
 * would pass it. Older saves aren't shown anywhere, and the version numbers carry on from the counter.
 */
export const IMPORT_VERSIONS = 10;

type Write = (...commands: (string | number)[][]) => Promise<unknown[]>;

/**
 * Replace every team, bot and the event with the backup's, and clear the final and scrimmage, which
 * belong to the old teams. Teams not in the backup are removed, so importing the same file twice gives
 * the same state. All of it is one transaction: if it fails, nothing on the server has changed.
 * `write` is the transaction; tests swap it to check that nothing is written before it.
 */
export async function importBackup(backup: Backup, write: Write = transaction): Promise<void> {
  const [current, final] = await Promise.all([listTeams(), finalMeta()]);
  const clear = [...ROSTER_KEYS, ...current.flatMap((team) => teamKeys(team.id)), ...finalKeys(final), ...SCRIMMAGE_KEYS];
  const restore = backup.teams.flatMap((entry) => {
    const id = entry.team.id;
    const versions = entry.versions.slice(0, IMPORT_VERSIONS)
      .map((version) => ({ v: version.v, savedAt: version.savedAt, config: parseTeamConfig(version.config, CHARTS_ALLOWED).config }));
    const lessons = Object.entries(entry.lessons).map(([lesson, at]) => ["HSET", progressKey(id), lesson, String(at)]);
    const look = entry.snack ? parseLook(entry.snack) : null;
    return [
      ...teamKeys(id).map((key) => ["DEL", key]),
      ...restoreTeamCommands(entry.team),
      ...restoreVersionCommands(id, entry.counter, versions),
      ...lessons,
      ...(look ? [["SET", snackKey(id), JSON.stringify(look)]] : []),
    ];
  });
  await write(...clear.map((key) => ["DEL", key]), ...restore, restoreEventCommand(backup.event));
  await refreshSnapshot();
}
