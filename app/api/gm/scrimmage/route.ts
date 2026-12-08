import type { ScrimmageSummary } from "@/lib/event";
import { isGm } from "@/lib/server/auth";
import { saveScrimmage } from "@/lib/server/scrimmage";
import { refreshSnapshot } from "@/lib/server/snapshot";

// POST { games, standings }: save a scrimmage the projector or GM page just ran.

export async function POST(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Partial<ScrimmageSummary> | null;
  const ok = body && Number.isInteger(body.games) && Array.isArray(body.standings) &&
    body.standings.every((s) => typeof s.id === "string" && typeof s.name === "string" && typeof s.wins === "number");
  if (!ok) return Response.json({ error: "That doesn't look like a scrimmage result" }, { status: 400 });
  const standings = body.standings!.map((s) => ({ id: s.id, name: s.name, color: String(s.color), wins: s.wins, avgFinish: Number(s.avgFinish) }));
  const scrimmage = await saveScrimmage({ at: Date.now(), games: body.games!, standings });
  await refreshSnapshot();
  return Response.json({ scrimmage });
}
