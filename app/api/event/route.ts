import { effectivePhase, isLocked, type PublicEvent } from "@/lib/event";
import { getEvent } from "@/lib/server/event";
import { finalMeta } from "@/lib/server/final";
import { latestScrimmage } from "@/lib/server/scrimmage";
import { listTeams } from "@/lib/server/teams";

// GET: phase, build clock, server time, team names and the latest scrimmage. Public: no settings, no codes.

export async function GET() {
  const now = Date.now();
  const [event, teams, scrimmage, final] = await Promise.all([getEvent(), listTeams(), latestScrimmage(), finalMeta()]);
  const body: PublicEvent = {
    event, now,
    phase: effectivePhase(event, now),
    locked: isLocked(event, now),
    teams: teams.map((t) => ({ id: t.id, name: t.name, color: t.color })),
    scrimmage,
    finalReady: final !== null,
    finalAt: final?.at ?? null,
  };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
