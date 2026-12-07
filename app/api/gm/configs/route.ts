import { starterFor } from "@/lib/bot/teamConfig";
import { lockTime } from "@/lib/event";
import { isGm } from "@/lib/server/auth";
import { getEvent } from "@/lib/server/event";
import { configsForRun } from "@/lib/server/lockSnapshot";
import { listTeams } from "@/lib/server/teams";
import { v2Enabled } from "@/lib/server/v2";

// GET: every team's config for scrimmages and the final (run on the projector laptop).
// Once locked, each team plays its newest version saved at or before the lock, so a save that
// lands during the lock request can't slip into the final. The snapshot is stored, so re-runs match.
// A team with nothing saved by then gets the starter (the starter chart with v2 on) with v: 0, so it can still play.

/** Right after a lock the snapshot waits up to SETTLE_MS (10 s) for saves still on their way. */
export const maxDuration = 30;

export async function GET(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const [teams, event] = await Promise.all([listTeams(), getEvent()]);
  const lockedAt = lockTime(event, Date.now());
  const versions = await configsForRun(teams.map((team) => team.id), lockedAt);
  const starter = starterFor(v2Enabled());
  return Response.json(
    {
      lockedAt,
      teams: teams.map((team, index) => ({
        id: team.id, name: team.name, color: team.color,
        v: versions[index]?.v ?? 0,
        config: versions[index]?.config ?? starter,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
