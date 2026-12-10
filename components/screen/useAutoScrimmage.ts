import { useEffect, useRef } from "react";
import { scrimmageSlot } from "@/lib/event";
import { runScrimmage } from "@/lib/client/gmRuns";
import type { useEvent } from "@/lib/client/useEvent";
import { usePool } from "@/lib/client/usePool";

type Ev = ReturnType<typeof useEvent>;

/**
 * While the build screen is open, runs a scrimmage every 15 minutes of build time, so the room sees
 * who's strong without seeing anyone's settings. Shared by the standard and Snack Squad build screens.
 */
export function useAutoScrimmage(ev: Ev, headers: Record<string, string>) {
  const pool = usePool();
  const { data, now, refresh } = ev;
  const { slot: due, needed, nextAt } = data ? scrimmageSlot(data.event, data.scrimmage?.at ?? 0, now) : { slot: 0, needed: false, nextAt: null };
  const tried = useRef(-1);
  const { run, running } = pool;

  useEffect(() => {
    if (!needed || running || tried.current === due) return;
    tried.current = due; // one try per slot, even if it fails (say, fewer than 2 teams have saved)
    runScrimmage(headers, run).then(() => refresh()).catch(() => { /* shown as "no scrimmage yet" */ });
  }, [needed, running, due, headers, run, refresh]);

  return { running, done: pool.done, total: pool.total, nextAt, endsAt: data?.event.buildEndsAt ?? now };
}
