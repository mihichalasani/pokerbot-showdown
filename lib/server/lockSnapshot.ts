import { type ConfigVersion, configAt, latestConfig } from "./configs";
import { redis } from "./store";

// Once locked, the first lookup decides what each team plays and stores it. Later lookups read the
// stored copy, so a save that was already in flight at the lock (stamped before it, written after)
// can't change the final between one run and the next.

/** Long enough to re-run the final after the event, then Redis drops it. */
const SNAPSHOT_TTL_SECONDS = 3 * 24 * 60 * 60;
const snapshotKey = (lockedAt: number) => `pbs:locksnap:${lockedAt}`;
/** Team id to the version it plays, or null for a team with nothing saved by the lock. */
type Snapshot = Record<string, ConfigVersion | null>;

/** The version each team plays in a scrimmage or the final: the lock snapshot once locked, otherwise its latest save. */
export async function configsForRun(teamIds: string[], lockedAt: number | null): Promise<(ConfigVersion | null)[]> {
  if (lockedAt === null) return Promise.all(teamIds.map((teamId) => latestConfig(teamId)));
  const snapshot = await lockSnapshot(teamIds, lockedAt);
  // A team added after the lock isn't in the snapshot; it plays what it had saved by the lock, if anything.
  return Promise.all(teamIds.map((teamId) => (teamId in snapshot ? snapshot[teamId] : configAt(teamId, lockedAt))));
}

async function lockSnapshot(teamIds: string[], lockedAt: number): Promise<Snapshot> {
  const key = snapshotKey(lockedAt);
  const [stored] = await redis(["GET", key]);
  if (stored) return JSON.parse(String(stored)) as Snapshot;

  const versions = await Promise.all(teamIds.map((teamId) => configAt(teamId, lockedAt)));
  const fresh: Snapshot = Object.fromEntries(teamIds.map((teamId, index) => [teamId, versions[index]]));
  // NX: if another GM tab stored a snapshot first, theirs wins, and we read it back.
  const [, winner] = await redis(["SET", key, JSON.stringify(fresh), "NX", "EX", SNAPSHOT_TTL_SECONDS], ["GET", key]);
  return JSON.parse(String(winner)) as Snapshot;
}
