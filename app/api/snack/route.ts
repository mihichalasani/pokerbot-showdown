import { lookFor } from "@/components/snack/snackLook";
import { currentTeam } from "@/lib/server/auth";
import { getSnack, setSnack } from "@/lib/server/snacks";
import { refreshSnapshot } from "@/lib/server/snapshot";
import { v2Enabled } from "@/lib/server/v2";

// GET: this team's snack (its color's snack until it picks). POST { look }: pick one.
// Cosmetic, so it works in every phase, after the lock too. v2 only: v1 has no snacks.

export async function GET() {
  if (!v2Enabled()) return Response.json({ error: "not found" }, { status: 404 });
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  const picked = await getSnack(team.id);
  return Response.json({ look: picked ?? lookFor(team.color), picked: picked !== null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!v2Enabled()) return Response.json({ error: "not found" }, { status: 404 });
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { look?: unknown } | null;
  const look = await setSnack(team.id, body?.look);
  if (!look) return Response.json({ error: "That isn't a snack you can pick." }, { status: 400 });
  await refreshSnapshot(); // so the projector shows it on its next poll
  return Response.json({ look, picked: true });
}
