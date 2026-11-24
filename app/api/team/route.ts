import { currentTeam } from "@/lib/server/auth";
import { latestConfig } from "@/lib/server/configs";

// GET: the logged-in team and its latest saved config (null before the first save).

export async function GET() {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  const latest = await latestConfig(team.id);
  return Response.json(
    { team: { id: team.id, name: team.name, members: team.members, color: team.color }, latest },
    { headers: { "Cache-Control": "no-store" } },
  );
}
