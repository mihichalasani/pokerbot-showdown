import { type ConfigVersion, configAt, latestConfig } from "./configs";
import { redis, REDIS_TIMEOUT_MS } from "./store";

// Once locked, every save stamped at or before the lock counts, and nothing after it.
// A save stamped just before the lock can still be on its way to Redis, so the snapshot waits until
// SETTLE_MS after the lock, by which time every such write has landed or timed out. The first lookup
// after that stores what each team plays; later lookups read the stored copy, so re-runs match.
// See docs/decisions/0003-lock-snapshot.md.

/** Twice the Redis timeout: any write stamped before the lock has finished by then. */
export const SETTLE_MS = 2 * REDIS_TIMEOUT_MS;
/** Long enough to re-run the final after the event, then Redis drops it. */
const SNAPSHOT_TTL_SECONDS = 3 * 24 * 60 * 60;
const snapshotKey = (lockedAt: number) => `pbs:locksnap:${lockedAt}`;
/** Team id to the version it plays, or null for a team with nothing saved by the lock. */
type Snapshot = Record<string, ConfigVersion | null>;

/** How long to wait before the snapshot can be taken: zero once SETTLE_MS has passed since the lock. */
export function settleDelay(lockedAt: number, now: number): number {
  return Math.max(0, lockedAt + SETTLE_MS - now);
}

/** The version each team plays in a scrimmage or the final: the lock snapshot once locked, otherwise its latest save. */
export async function configsForRun(teamIds: string[], lockedAt: number | null, now = Date.now()): Promise<(ConfigVersion | null)[]> {
  if (lockedAt === null) return Promise.all(teamIds.map((teamId) => latestConfig(teamId)));
  const delay = settleDelay(lockedAt, now);
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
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
