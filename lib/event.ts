// Event phases, shared by server and browser. The server owns the phase and the build clock;
// every screen derives what to show from these, so nobody's laptop clock can unlock anything.

import type { Look } from "./snackLook";

export const PHASES = ["setup", "learn", "build", "locked", "final", "results"] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_NAMES: Record<Phase, string> = {
  setup: "Setup", learn: "Learn", build: "Build", locked: "Locked", final: "The final", results: "Results",
};

export interface EventState {
  phase: Phase;
  buildStartedAt: number | null;
  buildEndsAt: number | null;
  lockedAt: number | null; // set when the GM locks early; otherwise the lock is buildEndsAt
}

export const INITIAL_EVENT: EventState = { phase: "setup", buildStartedAt: null, buildEndsAt: null, lockedAt: null };

/** Build time when the GM starts it without changing the number. */
export const DEFAULT_BUILD_MINUTES = 60;
/** The build-time box takes whole minutes in this range. Anything below is refused, never turned into 1 minute. */
export const MIN_BUILD_MINUTES = 1;
export const MAX_BUILD_MINUTES = 180;
/** The projector runs a scrimmage this often during build time. */
export const SCRIMMAGE_EVERY_MS = 15 * 60_000;

/** Build turns into Locked by itself when the clock runs out. */
export function effectivePhase(e: EventState, now: number): Phase {
  if (e.phase === "build" && e.buildEndsAt !== null && now >= e.buildEndsAt) return "locked";
  return e.phase;
}

/** A manual scrimmage this close before a slot counts for that slot, so the room doesn't get two in a row. */
const SCRIMMAGE_GRACE_MS = 5 * 60_000;

/**
 * Scrimmage slots fall every SCRIMMAGE_EVERY_MS of build time (the first one 15 minutes in).
 * `needed` is true when the current slot hasn't had a scrimmage yet; `slot` lets the caller try each slot once.
 */
export function scrimmageSlot(e: EventState, lastScrimmageAt: number, now: number): { slot: number; needed: boolean; nextAt: number | null } {
  if (e.phase !== "build" || e.buildStartedAt === null || e.buildEndsAt === null) return { slot: 0, needed: false, nextAt: null };
  const slot = Math.floor((now - e.buildStartedAt) / SCRIMMAGE_EVERY_MS);
  const slotAt = e.buildStartedAt + slot * SCRIMMAGE_EVERY_MS;
  const nextAt = e.buildStartedAt + (slot + 1) * SCRIMMAGE_EVERY_MS;
  return {
    slot,
    needed: slot >= 1 && now < e.buildEndsAt && lastScrimmageAt < slotAt - SCRIMMAGE_GRACE_MS,
    nextAt: nextAt < e.buildEndsAt ? nextAt : null,
  };
}

export function isLocked(e: EventState, now: number): boolean {
  const p = effectivePhase(e, now);
  return p === "locked" || p === "final" || p === "results";
}

/**
 * When the lock happened, or null while building is open (or the event never locked).
 * The GM's Lock sets lockedAt; when the clock just runs out, lockedAt stays null and the lock is buildEndsAt.
 */
export function lockTime(e: EventState, now: number): number | null {
  if (!isLocked(e, now)) return null;
  return e.lockedAt ?? e.buildEndsAt;
}

/** What /api/event sends everyone: the event plus what the screens need, never anyone's settings. */
export interface PublicEvent {
  event: EventState;
  phase: Phase;
  locked: boolean;
  now: number; // server time, so browsers can correct their own clocks
  teams: { id: string; name: string; color: string; look?: Look }[]; // look only once a team picked its snack
  scrimmage: ScrimmageSummary | null;
  finalReady: boolean;
  finalAt: number | null; // changes if the GM re-runs the final, so screens know to reload it
}

export interface ScrimmageSummary {
  n: number;
  at: number;
  games: number;
  standings: { id: string; name: string; color: string; wins: number; avgFinish: number }[]; // best first
}
