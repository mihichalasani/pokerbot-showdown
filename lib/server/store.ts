// The only place state is stored. With Upstash env vars set (Vercel), it's Redis over REST;
// without them (dev, laptop backup) it's an in-memory copy of the same few Redis commands.
// Every write is a single atomic Redis command, so two teammates saving at once can't clobber each other.

type Arg = string | number;

// Vercel's Upstash integration sets KV_REST_API_URL / _TOKEN (maybe with a prefix);
// a database made on upstash.com directly gives UPSTASH_REDIS_REST_URL / _TOKEN.
const urlVar = Object.keys(process.env).find((k) => k.endsWith("KV_REST_API_URL") || k === "UPSTASH_REDIS_REST_URL");
const REDIS_URL = urlVar && process.env[urlVar];
const REDIS_TOKEN = urlVar && process.env[urlVar.replace(/URL$/, "TOKEN")];
export const STORE_KIND: "redis" | "memory" = REDIS_URL && REDIS_TOKEN ? "redis" : "memory";
const REDIS_TIMEOUT_MS = 5_000;

/** On Vercel each request can land on a different server, so memory would lose teams between clicks. */
function refuseMemoryOnVercel() {
  if (STORE_KIND === "memory" && process.env.VERCEL) throw new Error("No Redis on Vercel: add the Upstash integration (README, Deploying)");
}

/** Commands sent since this server started. Upstash bills per command, so tests check the cost of hot paths. */
export const commandsSent = { count: 0 };

/** Run Redis commands in order and return each result. */
export function redis(...commands: Arg[][]): Promise<unknown[]> {
  return send("pipeline", commands);
}

/**
 * Run Redis commands as one transaction (MULTI/EXEC): all of them land, or none do, and nothing else
 * runs in between. The memory store runs them synchronously, which gives the same guarantee.
 */
export function transaction(...commands: Arg[][]): Promise<unknown[]> {
  return send("multi-exec", commands);
}

async function send(endpoint: "pipeline" | "multi-exec", commands: Arg[][]): Promise<unknown[]> {
  commandsSent.count += commands.length;
  refuseMemoryOnVercel();
  if (STORE_KIND === "memory") return commands.map(memory);
  const r = await fetch(`${REDIS_URL}/${endpoint}`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` }, body: JSON.stringify(commands.map((c) => c.map(String))),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return ((await r.json()) as { result?: unknown; error?: string }[]).map((x) => {
    if (x.error) throw new Error(`redis: ${x.error}`);
    return x.result;
  });
}

/**
 * A Redis Lua script, for a read-then-write that must happen in one step, plus the same logic for the
 * memory store. The memory version runs synchronously, so nothing can happen between its commands either.
 */
export interface Script {
  lua: string;
  inMemory: (keys: string[], args: string[], call: (...command: Arg[]) => unknown) => unknown;
}

export async function runScript(script: Script, keys: string[], args: Arg[]): Promise<unknown> {
  refuseMemoryOnVercel();
  if (STORE_KIND === "memory") return script.inMemory(keys, args.map(String), (...command) => memory(command));
  const [result] = await redis(["EVAL", script.lua, keys.length, ...keys, ...args]);
  return result;
}

// In-memory Redis: just the commands lib/server uses. Kept on globalThis so dev hot reloads don't wipe it.
const g = globalThis as unknown as { __pbsMemory?: Map<string, unknown> };
const mem = (g.__pbsMemory ??= new Map<string, unknown>());
const hash = (k: string) => (mem.get(k) as Map<string, string> | undefined) ?? new Map<string, string>();
const list = (k: string) => (mem.get(k) as string[] | undefined) ?? [];

function memory([op, key, ...args]: Arg[]): unknown {
  const k = String(key);
  const a = args.map(String);
  switch (String(op).toUpperCase()) {
    case "GET": return (mem.get(k) as string | undefined) ?? null;
    case "SET": mem.set(k, a[0]); return "OK";
    case "MGET": return [k, ...a].map((each) => (mem.get(each) as string | undefined) ?? null);
    case "DEL": return mem.delete(k) ? 1 : 0;
    case "INCR": { const n = Number(mem.get(k) ?? 0) + 1; mem.set(k, String(n)); return n; }
    case "HGET": return hash(k).get(a[0]) ?? null;
    case "HSET": { const h = hash(k); h.set(a[0], a[1]); mem.set(k, h); return 1; }
    case "HDEL": { const h = hash(k); const had = h.delete(a[0]); mem.set(k, h); return had ? 1 : 0; }
    case "HGETALL": return [...hash(k)].flat();
    case "LPUSH": { const l = [a[0], ...list(k)]; mem.set(k, l); return l.length; }
    case "LTRIM": { mem.set(k, list(k).slice(Number(a[0]), Number(a[1]) + 1)); return "OK"; }
    case "LINDEX": return list(k)[Number(a[0])] ?? null;
    case "LRANGE": return list(k).slice(Number(a[0]), Number(a[1]) === -1 ? undefined : Number(a[1]) + 1);
    default: throw new Error(`memory store: ${op} not supported`);
  }
}

/** HGETALL answers [field, value, field, value, ...]. */
export function pairs(flat: unknown): Map<string, string> {
  const a = (flat ?? []) as string[];
  return new Map(a.flatMap((_, i) => (i % 2 ? [] : [[a[i], a[i + 1]] as [string, string]])));
}
