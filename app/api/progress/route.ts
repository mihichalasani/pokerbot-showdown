import { LESSONS } from "@/lib/lessons";
import { currentTeam } from "@/lib/server/auth";
import { getProgress, markDone } from "@/lib/server/progress";

// GET: lessons this team has finished. POST { lesson }: mark one finished (after its check is passed).

export async function GET() {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  return Response.json({ done: await getProgress(team.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { lesson?: unknown } | null;
  const lesson = Number(body?.lesson);
  if (!LESSONS.some((l) => l.n === lesson)) return Response.json({ error: "No such lesson" }, { status: 400 });
  return Response.json({ done: await markDone(team.id, lesson) });
}
