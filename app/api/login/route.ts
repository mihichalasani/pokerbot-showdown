import { cookies } from "next/headers";
import { cookieOptions, sessionValue, TEAM_COOKIE } from "@/lib/server/auth";
import { teamByCode } from "@/lib/server/teams";

// POST { code }: log a team in with its join code. DELETE: log out.

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const team = await teamByCode(String(body?.code ?? ""));
  if (!team) return Response.json({ error: "That code doesn't match a team. Check the slip and try again." }, { status: 401 });
  (await cookies()).set(TEAM_COOKIE, sessionValue(team.id), cookieOptions);
  return Response.json({ team: { id: team.id, name: team.name } });
}

export async function DELETE() {
  (await cookies()).delete(TEAM_COOKIE);
  return Response.json({ ok: true });
}
