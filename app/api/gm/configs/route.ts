import { fitToSwitch, starterFor } from "@/lib/bot/teamConfig";
import { lockTime } from "@/lib/event";
import { isGm } from "@/lib/server/auth";
import { latestConfig } from "@/lib/server/configs";
import { getEvent } from "@/lib/server/event";
import { listTeams } from "@/lib/server/teams";
import { v2Enabled } from "@/lib/server/v2";

// GET: every team's latest saved config, for scrimmages and the final (run on the projector laptop).
// Once locked, the save gate refuses every save in the same Redis step as the write, so the latest
// version is exactly what the team had committed at the lock, however late the GM clicks Run.
// A team that never saved gets the starter (the starter chart with v2 on) with v: 0, so it can still play.
// A bot saved under the other setting keeps its starting-hands grid and plays the starter for the rest.

export async function GET(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const [teams, event] = await Promise.all([listTeams(), getEvent()]);
  const latest = await Promise.all(teams.map((team) => latestConfig(team.id)));
  const v2 = v2Enabled();
  const starter = starterFor(v2);
  return Response.json(
    {
      lockedAt: lockTime(event, Date.now()),
      teams: teams.map((team, index) => ({
        id: team.id, name: team.name, color: team.color,
        v: latest[index]?.v ?? 0,
        config: latest[index] ? fitToSwitch(latest[index].config, v2).config : starter,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
