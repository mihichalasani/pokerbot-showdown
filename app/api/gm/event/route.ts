import { isGm } from "@/lib/server/auth";
import { parseAction } from "@/lib/server/event";
import { runGmAction } from "@/lib/server/gmAction";

// POST a GM action: { type: "startBuild", minutes } | { type: "extend", minutes } | { type: "lock" }
// | { type: "phase", phase } | { type: "reset" }, plus `reopen: true` once the GM confirmed reopening
// saving after the lock (lib/server/gmAction.ts). Reset also clears scrimmages and the final (teams stay).

export async function POST(req: Request) {
  if (!isGm(req)) return Response.json({ error: "Wrong GM key" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { reopen?: unknown } | null;
  const action = parseAction(body);
  if (!action) return Response.json({ error: "Unknown action" }, { status: 400 });
  const result = await runGmAction(action, body?.reopen === true, Date.now());
  if ("refused" in result) return Response.json({ error: result.refused }, { status: 409 });
  return Response.json({ event: result.event });
}
