import { type EventState, INITIAL_EVENT, isLocked, lockTime, type Phase, PHASES } from "@/lib/event";
import { redis } from "./store";

/** The event record. Saves read it inside Redis too (saveGate.ts), so it is the only lock state. */
export const EVENT_KEY = "pbs:event";
const MAX_BUILD_MINUTES = 180;

export async function getEvent(): Promise<EventState> {
  const [raw] = await redis(["GET", EVENT_KEY]);
  return raw ? { ...INITIAL_EVENT, ...(JSON.parse(String(raw)) as EventState) } : INITIAL_EVENT;
}

async function setEvent(e: EventState): Promise<EventState> {
  await redis(["SET", EVENT_KEY, JSON.stringify(e)]);
  return e;
}

export type EventAction =
  | { type: "phase"; phase: Phase }
  | { type: "startBuild"; minutes: number }
  | { type: "extend"; minutes: number }
  | { type: "lock" }
  | { type: "reset" };

const minutes = (m: unknown) => Math.min(MAX_BUILD_MINUTES, Math.max(1, Math.round(Number(m) || 0)));

/** Parse a GM action from a request body, or null if it isn't one. */
export function parseAction(body: unknown): EventAction | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.type === "phase" && PHASES.includes(b.phase as Phase)) return { type: "phase", phase: b.phase as Phase };
  if (b.type === "startBuild" || b.type === "extend") return { type: b.type, minutes: minutes(b.minutes) };
  if (b.type === "lock" || b.type === "reset") return { type: b.type };
  return null;
}

export async function applyAction(a: EventAction, now: number): Promise<EventState> {
  const e = await getEvent();
  switch (a.type) {
    case "startBuild":
      return setEvent({ ...e, phase: "build", buildStartedAt: now, buildEndsAt: now + a.minutes * 60_000, lockedAt: null });
    case "extend": {
      // Works during build and after the clock ran out (reopens building).
      const base = Math.max(e.buildEndsAt ?? now, now);
      return setEvent({ ...e, phase: "build", buildStartedAt: e.buildStartedAt ?? now, buildEndsAt: base + a.minutes * 60_000, lockedAt: null });
    }
    case "lock": {
      // Already locked (the clock ran out, or an earlier Lock)? Keep that moment, so the final's cutoff never moves.
      const cutoff = lockTime(e, now) ?? now;
      return setEvent({ ...e, phase: "locked", lockedAt: cutoff, buildEndsAt: e.buildEndsAt !== null && e.buildEndsAt < cutoff ? e.buildEndsAt : cutoff });
    }
    case "phase": {
      const locking = isLocked({ ...e, phase: a.phase }, now);
      return setEvent({ ...e, phase: a.phase, lockedAt: locking ? lockTime(e, now) ?? now : e.lockedAt });
    }
    case "reset":
      return setEvent(INITIAL_EVENT);
  }
}

/** Put the event back exactly as a backup has it. The lock lives in this record, so a locked event stays locked. */
export async function restoreEvent(e: EventState): Promise<EventState> {
  return setEvent({ ...INITIAL_EVENT, ...e });
}
