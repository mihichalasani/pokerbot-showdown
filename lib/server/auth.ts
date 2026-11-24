import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getTeam, type Team } from "./teams";

// A team is logged in by a signed cookie holding its id. No accounts or passwords: the join
// code is the secret. In production both secrets must be set (see README); dev has defaults.

export const TEAM_COOKIE = "pbs_team";
const SESSION_HOURS = 12;
const DEV = process.env.NODE_ENV !== "production";

function secret(): string {
  const s = process.env.SESSION_SECRET ?? (DEV ? "dev-session-secret" : "");
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("base64url");

export function sessionValue(teamId: string): string {
  return `${teamId}.${sign(teamId)}`;
}

export const cookieOptions = {
  httpOnly: true, sameSite: "lax" as const, path: "/", secure: !DEV, maxAge: SESSION_HOURS * 3600,
};

/** The logged-in team, or null. */
export async function currentTeam(): Promise<Team | null> {
  const raw = (await cookies()).get(TEAM_COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig) return null;
  const want = Buffer.from(sign(id));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return getTeam(id);
}

/** Game masters send the GM key in the x-gm-key header. Dev key is "gm". */
export function isGm(req: Request): boolean {
  const key = process.env.GM_KEY ?? (DEV ? "gm" : "");
  if (!key) return false;
  const got = Buffer.from(req.headers.get("x-gm-key") ?? "");
  const want = Buffer.from(key);
  return got.length === want.length && timingSafeEqual(got, want);
}
