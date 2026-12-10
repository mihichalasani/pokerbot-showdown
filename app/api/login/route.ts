import { cookies } from "next/headers";
import { cookieOptions, sessionValue, TEAM_COOKIE } from "@/lib/server/auth";
import { getSnack } from "@/lib/server/snacks";
import { teamByCode } from "@/lib/server/teams";
import { v2Enabled } from "@/lib/server/v2";

// POST { code }: log a team in with its join code. DELETE: log out.

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  const team = await teamByCode(String(body?.code ?? ""));
  if (!team) return Response.json({ error: "That code doesn't match a team. Check the slip and try again." }, { status: 401 });
  (await cookies()).set(TEAM_COOKIE, sessionValue(team.id), cookieOptions);
  // With v2 on, a team that hasn't picked its snack yet sees the picker first, once (Jerome, Dec 10).
  const pickSnack = v2Enabled() && (await getSnack(team.id)) === null;
  return Response.json({ team: { id: team.id, name: team.name }, pickSnack });
}

export async function DELETE() {
  (await cookies()).delete(TEAM_COOKIE);
  return Response.json({ ok: true });
}
