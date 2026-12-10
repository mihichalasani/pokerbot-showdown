import { useEffect, useRef } from "react";
import { scrimmageSlot } from "@/lib/event";
import { api } from "@/lib/client/api";
import { runScrimmage } from "@/lib/client/gmRuns";
import type { useEvent } from "@/lib/client/useEvent";
import { usePool } from "@/lib/client/usePool";

type Ev = ReturnType<typeof useEvent>;

/**
 * While the build screen is open, runs a scrimmage every 15 minutes of build time, so the room sees
 * who's strong without seeing anyone's settings. Shared by the standard and Snack Squad build screens.
 * With several screens open, only the first to claim a slot runs it.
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
    // Only the first open screen to claim the slot runs it; any other screen skips (scrimmageClaim.ts).
    api<{ claimed: boolean }>("/api/gm/scrimmage/claim", { method: "POST", headers, json: { slot: due } })
      .then(({ claimed }) => (claimed ? runScrimmage(headers, run).then(() => refresh()) : undefined))
      .catch(() => { /* shown as "no scrimmage yet" */ });
  }, [needed, running, due, headers, run, refresh]);

  return { running, done: pool.done, total: pool.total, nextAt, endsAt: data?.event.buildEndsAt ?? now };
}
