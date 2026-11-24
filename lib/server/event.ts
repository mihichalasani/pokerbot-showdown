import { type EventState, INITIAL_EVENT, type Phase, PHASES } from "@/lib/event";
import { redis } from "./store";

const KEY = "pbs:event";
const MAX_BUILD_MINUTES = 180;

export async function getEvent(): Promise<EventState> {
  const [raw] = await redis(["GET", KEY]);
  return raw ? { ...INITIAL_EVENT, ...(JSON.parse(String(raw)) as EventState) } : INITIAL_EVENT;
}

async function setEvent(e: EventState): Promise<EventState> {
  await redis(["SET", KEY, JSON.stringify(e)]);
  return e;
}

export type EventAction =
  | { type: "phase"; phase: Phase }
  | { type: "startBuild"; minutes: number }
  | { type: "extend"; minutes: number }
  | { type: "lock" }
  | { type: "unlockAll"; value: boolean }
  | { type: "reset" };

const minutes = (m: unknown) => Math.min(MAX_BUILD_MINUTES, Math.max(1, Math.round(Number(m) || 0)));

/** Parse a GM action from a request body, or null if it isn't one. */
export function parseAction(body: unknown): EventAction | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.type === "phase" && PHASES.includes(b.phase as Phase)) return { type: "phase", phase: b.phase as Phase };
  if (b.type === "startBuild" || b.type === "extend") return { type: b.type, minutes: minutes(b.minutes) };
  if (b.type === "lock" || b.type === "reset") return { type: b.type };
  if (b.type === "unlockAll" && typeof b.value === "boolean") return { type: "unlockAll", value: b.value };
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
    case "lock":
      return setEvent({ ...e, phase: "locked", lockedAt: now, buildEndsAt: e.buildEndsAt && e.buildEndsAt < now ? e.buildEndsAt : now });
    case "phase":
      return setEvent({ ...e, phase: a.phase, lockedAt: a.phase === "locked" && !e.lockedAt ? now : e.lockedAt });
    case "unlockAll":
      return setEvent({ ...e, unlockAll: a.value });
    case "reset":
      return setEvent({ ...INITIAL_EVENT, unlockAll: e.unlockAll }); // a reset reruns the event, not the lesson rules
  }
}
