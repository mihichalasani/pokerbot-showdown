import type { ScrimmageSummary } from "@/lib/event";
import { CLAIM_KEY } from "./scrimmageClaim";
import { redis } from "./store";

// Only the latest scrimmage matters: it's what the projector and teams see during build time.
const KEY = "pbs:scrim";
const COUNTER = "pbs:scrim:n";

export async function latestScrimmage(): Promise<ScrimmageSummary | null> {
  const [raw] = await redis(["GET", KEY]);
  return raw ? (JSON.parse(String(raw)) as ScrimmageSummary) : null;
}

export async function saveScrimmage(s: Omit<ScrimmageSummary, "n">): Promise<ScrimmageSummary> {
  const [n] = await redis(["INCR", COUNTER]);
  const saved = { ...s, n: Number(n) };
  await redis(["SET", KEY, JSON.stringify(saved)]);
  return saved;
}

/** Every key scrimmages use, the slot claim too, so a reset or an import starts the slots over. */
export const SCRIMMAGE_KEYS = [KEY, COUNTER, CLAIM_KEY];

export async function clearScrimmages(): Promise<void> {
  await redis(...SCRIMMAGE_KEYS.map((key) => ["DEL", key]));
}
