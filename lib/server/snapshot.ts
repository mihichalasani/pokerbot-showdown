import { effectivePhase, isLocked, type PublicEvent, type ScrimmageSummary, type EventState } from "@/lib/event";
import { getEvent } from "./event";
import { finalMeta } from "./final";
import { latestScrimmage } from "./scrimmage";
import { getSnacks } from "./snacks";
import { redis, runScript, type Script } from "./store";
import { listTeams } from "./teams";

// Everything /api/event returns, kept in one key, so each poll costs one Redis command instead of
// four. Upstash's free tier allows 500k commands a month and polling is most of event day's use.
// Every route that changes the event, the teams, a snack, the scrimmage or the final calls refreshSnapshot.

const KEY = "pbs:snapshot";
/** Counts rebuilds. Each rebuild takes its number before it reads anything. */
const REBUILDS_KEY = "pbs:snapshot:rebuilds";
/** The number of the rebuild whose snapshot is in KEY. */
const WRITTEN_KEY = "pbs:snapshot:written";

/**
 * A snapshot older than this is rebuilt on the next poll. A safety net only, for a change whose
 * rebuild failed: screens are wrong for at most this long.
 */
const MAX_AGE_MS = 60_000;

/**
 * Write a snapshot unless a later-numbered rebuild already wrote one. Two rebuilds can overlap, say a
 * team picking a snack while the GM posts the final. The one that started later has seen every change
 * the other saw, so the earlier one must not overwrite it, or the projector would miss the final.
 * KEYS: snapshot, written number. ARGV: snapshot JSON, this rebuild's number. Returns 1 if written.
 */
export const WRITE_IF_NEWEST: Script = {
  lua: `
local written = tonumber(redis.call('GET', KEYS[2]) or '0')
if written > tonumber(ARGV[2]) then return 0 end
redis.call('SET', KEYS[1], ARGV[1])
redis.call('SET', KEYS[2], ARGV[2])
return 1
`,
  inMemory: ([snapshotKey, writtenKey], [snapshotJson, rebuild], call) => {
    const written = Number(call("GET", writtenKey) ?? 0);
    if (written > Number(rebuild)) return 0;
    call("SET", snapshotKey, snapshotJson);
    call("SET", writtenKey, rebuild);
    return 1;
  },
};

interface Snapshot {
  event: EventState;
  teams: PublicEvent["teams"];
  scrimmage: ScrimmageSummary | null;
  finalAt: number | null;
  builtAt: number;
}

/** Re-read the parts and rewrite the snapshot. Call after any change to one of them. */
export async function refreshSnapshot(now = Date.now()): Promise<Snapshot> {
  const [rebuild] = await redis(["INCR", REBUILDS_KEY]);
  const [event, teams, scrimmage, final] = await Promise.all([getEvent(), listTeams(), latestScrimmage(), finalMeta()]);
  const looks = await getSnacks(teams.map((team) => team.id));
  const snapshot: Snapshot = {
    event,
    // A team's picked snack rides along only once it has picked; screens fall back to its color's snack.
    teams: teams.map((team, index) => ({ id: team.id, name: team.name, color: team.color, ...(looks[index] ? { look: looks[index] } : {}) })),
    scrimmage,
    finalAt: final?.at ?? null,
    builtAt: now,
  };
  await runScript(WRITE_IF_NEWEST, [KEY, WRITTEN_KEY], [JSON.stringify(snapshot), Number(rebuild)]);
  return snapshot;
}

async function readSnapshot(now: number): Promise<Snapshot> {
  const [raw] = await redis(["GET", KEY]);
  const snapshot = raw ? (JSON.parse(String(raw)) as Snapshot) : null;
  return snapshot && now - snapshot.builtAt < MAX_AGE_MS ? snapshot : refreshSnapshot(now);
}

/** What /api/event returns. One Redis command, unless the snapshot is missing or old. */
export async function publicEvent(now = Date.now()): Promise<PublicEvent> {
  const { event, teams, scrimmage, finalAt } = await readSnapshot(now);
  return {
    event, now, teams, scrimmage, finalAt,
    phase: effectivePhase(event, now),
    locked: isLocked(event, now),
    finalReady: finalAt !== null,
  };
}
