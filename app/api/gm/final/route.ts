import { isLocked } from "@/lib/event";
import { type Checkpoint, validCheckpoints } from "@/lib/finalTotals";
import { ENGINE_VERSION } from "@/lib/poker/version";
import type { HandLog } from "@/lib/poker/tournament";
import { isGm } from "@/lib/server/auth";
import { getEvent } from "@/lib/server/event";
import { type FinalTeam, getFinal, saveFinal } from "@/lib/server/final";
import { refreshSnapshot } from "@/lib/server/snapshot";

// GET: the final's result and featured hand logs, for /screen.
// POST { seed, games, teams, checkpoints, seats, logs }: save the final. Only once bots are locked,
// so the result always matches what teams can no longer change.

const denied = () => Response.json({ error: "Wrong GM key" }, { status: 401 });

export async function GET(req: Request) {
  if (!isGm(req)) return denied();
  const final = await getFinal();
  if (!final) return Response.json({ error: "The final hasn't been run yet" }, { status: 404 });
  return Response.json(final, { headers: { "Cache-Control": "no-store" } });
}

interface Upload { seed: string; games: number; teams: FinalTeam[]; checkpoints: Checkpoint[]; game: number; seats: number[]; logs: HandLog[] }

export async function POST(req: Request) {
  if (!isGm(req)) return denied();
  if (!isLocked(await getEvent(), Date.now())) {
    return Response.json({ error: "Lock the bots first, so the final uses what teams can't change any more." }, { status: 409 });
  }
  const b = (await req.json().catch(() => null)) as Upload | null;
  const ok = b && typeof b.seed === "string" && Number.isInteger(b.games) && Array.isArray(b.teams) && b.teams.length > 1 &&
    validCheckpoints(b.checkpoints, b.teams.length, b.games) &&
    Number.isInteger(b.game) && b.game >= 0 && b.game < b.games &&
    Array.isArray(b.seats) && b.seats.length === b.teams.length && Array.isArray(b.logs);
  if (!ok) return Response.json({ error: "That doesn't look like a final result" }, { status: 400 });
  await saveFinal({ seed: b.seed, at: Date.now(), games: b.games, engine: ENGINE_VERSION, teams: b.teams, game: b.game, seats: b.seats }, b.checkpoints, b.logs);
  await refreshSnapshot();
  return Response.json({ ok: true });
}
