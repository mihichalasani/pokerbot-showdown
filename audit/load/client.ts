// Talks to a running app through its real APIs, the way laptops do. Shared by the load scripts.
// These scripts reset the event and add teams: point them only at a testing database, never the live site.

export const arg = (name: string, fallback: string) => {
  const index = process.argv.indexOf(`--${name}`);
  return index > 0 ? process.argv[index + 1] : fallback;
};

export const BASE_URL = arg("url", "http://localhost:3100");
const GM_KEY = process.env.GM_KEY ?? arg("key", "gm");

export interface Reply { status: number; body: Record<string, unknown>; ms: number }

export async function call(path: string, init: { method?: string; cookie?: string; gm?: boolean; json?: unknown } = {}): Promise<Reply> {
  const started = performance.now();
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.cookie) headers.cookie = init.cookie;
  if (init.gm) headers["x-gm-key"] = GM_KEY;
  const response = await fetch(BASE_URL + path, {
    method: init.method ?? (init.json === undefined ? "GET" : "POST"), headers,
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: response.status, body, ms: performance.now() - started };
}

export const gmAction = (action: Record<string, unknown>) => call("/api/gm/event", { gm: true, json: action });

/** Logs one laptop in with a join code and returns its cookie. */
export async function login(code: string): Promise<string> {
  const response = await fetch(BASE_URL + "/api/login", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }),
  });
  if (!response.ok) throw new Error(`login failed: ${response.status}`);
  return (response.headers.get("set-cookie") ?? "").split(";")[0];
}

/** Adds a team and logs one laptop in. Returns the team id, its join code and that laptop's cookie. */
export async function addTeamAndLogin(name: string): Promise<{ id: string; code: string; cookie: string }> {
  const added = await call("/api/gm/teams", { gm: true, json: { name, members: ["Player A", "Player B"] } });
  const team = added.body.team as { id: string; code: string };
  return { id: team.id, code: team.code, cookie: await login(team.code) };
}

/** Removes every team, so a run leaves the testing database as it found it (teams-wise). */
export async function removeAllTeams(): Promise<void> {
  const { body } = await call("/api/gm/teams", { gm: true });
  for (const team of (body.teams as { id: string }[]) ?? []) await call(`/api/gm/teams?id=${team.id}`, { method: "DELETE", gm: true });
}

export const percentile = (values: number[], share: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] : 0;
};
