import { type EventState, INITIAL_EVENT, isLocked, lockTime, MAX_BUILD_MINUTES, MIN_BUILD_MINUTES, type Phase, PHASES } from "@/lib/event";
import { redis } from "./store";

/** The event record. Saves read it inside Redis too (saveGate.ts), so it is the only lock state. */
export const EVENT_KEY = "pbs:event";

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

/** Whole minutes, capped at the maximum, or null for a blank, zero or negative time (an empty box mustn't start a 1-minute build). */
function minutes(input: unknown): number | null {
  const rounded = Math.round(Number(input));
  if (!Number.isFinite(rounded) || rounded < MIN_BUILD_MINUTES) return null;
  return Math.min(MAX_BUILD_MINUTES, rounded);
}

/** Parse a GM action from a request body, or null if it isn't one. */
export function parseAction(body: unknown): EventAction | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.type === "phase" && PHASES.includes(b.phase as Phase)) return { type: "phase", phase: b.phase as Phase };
  if (b.type === "startBuild" || b.type === "extend") {
    const length = minutes(b.minutes);
    return length === null ? null : { type: b.type, minutes: length };
  }
  if (b.type === "lock" || b.type === "reset") return { type: b.type };
  return null;
}

/** The event after an action, without saving it. */
export function nextEvent(e: EventState, a: EventAction, now: number): EventState {
  switch (a.type) {
    case "startBuild":
      return { ...e, phase: "build", buildStartedAt: now, buildEndsAt: now + a.minutes * 60_000, lockedAt: null };
    case "extend": {
      // Works during build and after the clock ran out (reopens building).
      const base = Math.max(e.buildEndsAt ?? now, now);
      return { ...e, phase: "build", buildStartedAt: e.buildStartedAt ?? now, buildEndsAt: base + a.minutes * 60_000, lockedAt: null };
    }
    case "lock": {
      // Already locked (the clock ran out, or an earlier Lock)? Keep that moment, so the final's cutoff never moves.
      const cutoff = lockTime(e, now) ?? now;
      return { ...e, phase: "locked", lockedAt: cutoff, buildEndsAt: e.buildEndsAt !== null && e.buildEndsAt < cutoff ? e.buildEndsAt : cutoff };
    }
    case "phase": {
      const locking = isLocked({ ...e, phase: a.phase }, now);
      return { ...e, phase: a.phase, lockedAt: locking ? lockTime(e, now) ?? now : e.lockedAt };
    }
    case "reset":
      return INITIAL_EVENT;
  }
}

export async function applyAction(a: EventAction, now: number): Promise<EventState> {
  return setEvent(nextEvent(await getEvent(), a, now));
}

/** The command that puts the event back exactly as a backup has it. The lock lives in this record, so a locked event stays locked. */
export const restoreEventCommand = (e: EventState) => ["SET", EVENT_KEY, JSON.stringify({ ...INITIAL_EVENT, ...e })];
