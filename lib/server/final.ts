import type { Checkpoint } from "@/lib/finalTotals";
import type { HandLog } from "@/lib/poker/tournament";
import { redis } from "./store";

// The final's result: run once on the projector laptop, uploaded here, played back on /screen.
// Hand logs go in chunks so no single Redis request gets near Upstash's 1 MB limit. The meta stays
// tiny because /api/event reads it on every poll; running totals have their own key.

export interface FinalTeam {
  id: string;
  name: string;
  color: string;
  v: number;     // the config version that played
  hash: number;  // of that config, so a re-run can prove it used the same bots
}

export interface FinalMeta {
  seed: string;
  at: number;
  games: number;
  engine: string;
  teams: FinalTeam[];        // contender order
  featured: { game: number; seats: number[]; hands: number; chunks: number }; // seats[seat] = team index
}

export interface FinalResult {
  meta: FinalMeta;
  checkpoints: Checkpoint[];
  logs: HandLog[];
}

const META = "pbs:final";
const TOTALS = "pbs:final:totals";
const chunkKey = (i: number) => `pbs:final:hands:${i}`;
const HANDS_PER_CHUNK = 15;

export async function saveFinal(meta: Omit<FinalMeta, "featured"> & { game: number; seats: number[] }, checkpoints: Checkpoint[], logs: HandLog[]): Promise<void> {
  await clearFinal();
  const chunks = Math.ceil(logs.length / HANDS_PER_CHUNK);
  for (let i = 0; i < chunks; i++) {
    await redis(["SET", chunkKey(i), JSON.stringify(logs.slice(i * HANDS_PER_CHUNK, (i + 1) * HANDS_PER_CHUNK))]);
  }
  await redis(["SET", TOTALS, JSON.stringify(checkpoints)]);
  const { game, seats, ...rest } = meta;
  const full: FinalMeta = { ...rest, featured: { game, seats, hands: logs.length, chunks } };
  await redis(["SET", META, JSON.stringify(full)]); // written last: a half-uploaded final never looks ready
}

export async function finalMeta(): Promise<FinalMeta | null> {
  const [raw] = await redis(["GET", META]);
  return raw ? (JSON.parse(String(raw)) as FinalMeta) : null;
}

export async function getFinal(): Promise<FinalResult | null> {
  const meta = await finalMeta();
  if (!meta) return null;
  const [totals, ...parts] = await redis(["GET", TOTALS], ...Array.from({ length: meta.featured.chunks }, (_, i) => ["GET", chunkKey(i)]));
  const checkpoints = totals ? (JSON.parse(String(totals)) as Checkpoint[]) : [];
  return { meta, checkpoints, logs: parts.flatMap((p) => (p ? (JSON.parse(String(p)) as HandLog[]) : [])) };
}

/** Every key the final uses, for the result described by `meta` (null: no final). */
export function finalKeys(meta: FinalMeta | null): string[] {
  const chunks = meta?.featured.chunks ?? 0;
  return [META, TOTALS, ...Array.from({ length: chunks }, (_, i) => chunkKey(i))];
}

export async function clearFinal(): Promise<void> {
  await redis(...finalKeys(await finalMeta()).map((key) => ["DEL", key]));
}
