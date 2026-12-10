import { type EventState, isLocked } from "@/lib/event";
import { applyAction, type EventAction, getEvent, nextEvent } from "./event";
import { clearFinal } from "./final";
import { clearScrimmages } from "./scrimmage";
import { refreshSnapshot } from "./snapshot";

// Runs a GM action, with the guard that keeps a stray click from reopening saving once bots are
// locked (Jerome, Dec 10). The /gm page sends `reopen` only after the GM confirms.

/** Shown if the page didn't know bots were locked yet, say the clock ran out a moment ago. */
export const REOPEN_REFUSED = "Bots are locked. Click again to confirm reopening saving.";

/** True if this action would let teams save again after the lock. Reset is its own confirmed action. */
export function reopensSaving(action: EventAction, event: EventState, now: number): boolean {
  if (action.type === "reset") return false;
  return isLocked(event, now) && !isLocked(nextEvent(event, action, now), now);
}

/**
 * Apply the action, or refuse it if it reopens saving without `reopen`. Reopening throws away the
 * final, since it was run on bots teams can now change. Reset clears scrimmages and the final.
 */
export async function runGmAction(action: EventAction, reopen: boolean, now: number): Promise<{ event: EventState } | { refused: string }> {
  const reopening = reopensSaving(action, await getEvent(), now);
  if (reopening && !reopen) return { refused: REOPEN_REFUSED };
  if (reopening) await clearFinal();
  if (action.type === "reset") await Promise.all([clearScrimmages(), clearFinal()]);
  const event = await applyAction(action, now);
  await refreshSnapshot();
  return { event };
}
