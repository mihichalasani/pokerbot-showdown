import { isGm } from "@/lib/server/auth";
import { getEvent } from "@/lib/server/event";
import { claimScrimmageSlot } from "@/lib/server/scrimmageClaim";

// POST { slot }: a /screen asks to run this build's scrimmage slot. { claimed: true } for the first
// screen to ask; every other screen gets false and skips it (lib/server/scrimmageClaim.ts).

export async function POST(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { slot?: unknown } | null;
  const slot = Number(body?.slot);
  const { buildStartedAt } = await getEvent();
  if (!Number.isInteger(slot) || slot < 1 || buildStartedAt === null) return Response.json({ error: "No such scrimmage slot" }, { status: 400 });
  return Response.json({ claimed: await claimScrimmageSlot(buildStartedAt, slot) }, { headers: { "Cache-Control": "no-store" } });
}
