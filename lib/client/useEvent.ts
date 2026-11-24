"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { effectivePhase, type PublicEvent } from "@/lib/event";
import { api } from "./api";

/** How often the clock display ticks. */
const TICK_MS = 250;

/**
 * The event as the server sees it, polled, plus a ticking clock corrected to server time.
 * The phase is recomputed every tick, so the build clock locks on screen right at 0:00.
 */
export function useEvent(pollMs = 3000) {
  const [data, setData] = useState<PublicEvent | null>(null);
  const [now, setNow] = useState(0);
  const offset = useRef(0);

  const refresh = useCallback(async () => {
    const sent = Date.now();
    const d = await api<PublicEvent>("/api/event");
    offset.current = d.now - (sent + Date.now()) / 2; // assume the server answered halfway through
    setData(d);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () => { refresh().catch(() => { /* offline for a moment: keep the last state */ }); };
    load();
    const poll = setInterval(() => { if (alive) load(); }, pollMs);
    const tick = setInterval(() => setNow(Date.now() + offset.current), TICK_MS);
    return () => { alive = false; clearInterval(poll); clearInterval(tick); };
  }, [pollMs, refresh]);

  const at = now || data?.now || 0;
  return { data, now: at, phase: data ? effectivePhase(data.event, at) : null, refresh };
}

/** "42:17" from milliseconds; 0:00 when it's run out. */
export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
