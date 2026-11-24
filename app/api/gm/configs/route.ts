import { STARTER_CONFIG } from "@/lib/bot/config";
import { isGm } from "@/lib/server/auth";
import { latestConfig } from "@/lib/server/configs";
import { listTeams } from "@/lib/server/teams";

// GET: every team's latest saved config, for scrimmages and the final (run on the projector laptop).
// A team that never saved gets the starter config with v: 0, so it can still play the final.

export async function GET(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const teams = await listTeams();
  const latest = await Promise.all(teams.map((t) => latestConfig(t.id)));
  return Response.json(
    {
      teams: teams.map((t, i) => ({
        id: t.id, name: t.name, color: t.color,
        v: latest[i]?.v ?? 0,
        config: latest[i]?.config ?? STARTER_CONFIG,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
