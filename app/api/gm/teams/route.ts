import { isGm } from "@/lib/server/auth";
import { latestMeta } from "@/lib/server/configs";
import { refreshSnapshot } from "@/lib/server/snapshot";
import { STORE_KIND } from "@/lib/server/store";
import { addTeam, listTeams, removeTeam, TeamNameTaken } from "@/lib/server/teams";

// Roster management for game masters (x-gm-key header).
// GET: every team with its code and latest save. POST { name, members }: add. DELETE ?id=: remove.

const denied = () => Response.json({ error: "Wrong GM key" }, { status: 401 });

export async function GET(req: Request) {
  if (!isGm(req)) return denied();
  const teams = await listTeams();
  const saves = await Promise.all(teams.map((t) => latestMeta(t.id)));
  return Response.json(
    { teams: teams.map((t, i) => ({ ...t, latest: saves[i] })), store: STORE_KIND },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  if (!isGm(req)) return denied();
  const body = (await req.json().catch(() => null)) as { name?: unknown; members?: unknown } | null;
  const name = String(body?.name ?? "").trim();
  const members = Array.isArray(body?.members) ? body.members.map(String) : [];
  if (!name) return Response.json({ error: "Give the team a name" }, { status: 400 });
  let team;
  try {
    team = await addTeam(name, members);
  } catch (err) {
    if (err instanceof TeamNameTaken) return Response.json({ error: err.message }, { status: 409 });
    throw err;
  }
  await refreshSnapshot();
  return Response.json({ team });
}

export async function DELETE(req: Request) {
  if (!isGm(req)) return denied();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!(await removeTeam(id))) return Response.json({ error: "No such team" }, { status: 404 });
  await refreshSnapshot();
  return Response.json({ ok: true });
}
