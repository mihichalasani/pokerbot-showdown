import { parseTeamConfig } from "@/lib/bot/teamConfig";
import { currentTeam } from "@/lib/server/auth";
import { latestMeta, saveConfig } from "@/lib/server/configs";
import { isLocked } from "@/lib/event";
import { getEvent } from "@/lib/server/event";
import { v2Enabled } from "@/lib/server/v2";

// GET: latest version number and time (cheap, polled to spot a teammate's save).
// POST { config }: validate and save a new version.

export async function GET() {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  return Response.json({ latest: await latestMeta(team.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  if (isLocked(await getEvent(), Date.now())) {
    return Response.json({ error: "Bots are locked, so changes can't be saved. Watch the big screen!" }, { status: 423 });
  }
  const body = (await req.json().catch(() => null)) as { config?: unknown } | null;
  const { config, errors } = parseTeamConfig(body?.config, v2Enabled());
  if (errors.length) return Response.json({ error: "That config has problems.", errors }, { status: 400 });
  return Response.json({ saved: await saveConfig(team.id, config) });
}
