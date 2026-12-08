import { isGm } from "@/lib/server/auth";
import { applyAction, parseAction } from "@/lib/server/event";
import { clearFinal } from "@/lib/server/final";
import { clearScrimmages } from "@/lib/server/scrimmage";
import { refreshSnapshot } from "@/lib/server/snapshot";

// POST a GM action: { type: "startBuild", minutes } | { type: "extend", minutes } | { type: "lock" }
// | { type: "phase", phase } | { type: "reset" }. Reset also clears scrimmages and the final (teams stay).

export async function POST(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const action = parseAction(await req.json().catch(() => null));
  if (!action) return Response.json({ error: "Unknown action" }, { status: 400 });
  if (action.type === "reset") await Promise.all([clearScrimmages(), clearFinal()]);
  const event = await applyAction(action, Date.now());
  await refreshSnapshot();
  return Response.json({ event });
}
