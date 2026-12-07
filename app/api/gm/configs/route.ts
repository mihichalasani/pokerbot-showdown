import { starterFor } from "@/lib/bot/teamConfig";
import { lockTime } from "@/lib/event";
import { isGm } from "@/lib/server/auth";
import { configForRun } from "@/lib/server/configs";
import { getEvent } from "@/lib/server/event";
import { listTeams } from "@/lib/server/teams";
import { v2Enabled } from "@/lib/server/v2";

// GET: every team's config for scrimmages and the final (run on the projector laptop).
// Once locked, each team plays its newest version saved at or before the lock, so a save that
// lands during the lock request or after an Extend's re-lock can't slip into the final.
// A team with nothing saved by then gets the starter (the starter chart with v2 on) with v: 0, so it can still play.

export async function GET(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const [teams, event] = await Promise.all([listTeams(), getEvent()]);
  const lockedAt = lockTime(event, Date.now());
  const versions = await Promise.all(teams.map((team) => configForRun(team.id, lockedAt)));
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
