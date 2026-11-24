// One slice of a big series (scrimmage or final). Started by usePool(); see lib/sim/pool.ts.
import { type PoolJob, type PoolPart, runPart } from "./pool";

export type PoolMessage =
  | { type: "game" }
  | { type: "done"; part: PoolPart }
  | { type: "error"; message: string };

const ctx = self as unknown as { postMessage(m: PoolMessage): void; onmessage: ((e: MessageEvent<PoolJob>) => void) | null };

ctx.onmessage = (e) => {
  try {
    const part = runPart(e.data, () => ctx.postMessage({ type: "game" }));
    ctx.postMessage({ type: "done", part });
  } catch (err) {
    ctx.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
