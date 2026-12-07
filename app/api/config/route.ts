import { parseTeamConfig } from "@/lib/bot/teamConfig";
import { currentTeam } from "@/lib/server/auth";
import { latestMeta, saveConfig } from "@/lib/server/configs";
import { v2Enabled } from "@/lib/server/v2";

// GET: latest version number and time (cheap, polled to spot a teammate's save).
// POST { config }: validate and save a new version, or 423 once bots are locked.

const LOCKED_MESSAGE = "Bots are locked, so changes can't be saved. Watch the big screen!";

export async function GET() {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  return Response.json({ latest: await latestMeta(team.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team) return Response.json({ error: "not logged in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { config?: unknown } | null;
  const { config, errors } = parseTeamConfig(body?.config, v2Enabled());
  if (errors.length) return Response.json({ error: "That config has problems.", errors }, { status: 400 });
  // The lock check happens inside the save, in the same Redis step (saveGate.ts).
  const saved = await saveConfig(team.id, config);
  if (!saved) return Response.json({ error: LOCKED_MESSAGE }, { status: 423 });
  return Response.json({ saved });
}
