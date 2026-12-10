"use client";

import type { useEvent } from "@/lib/client/useEvent";

type Ev = ReturnType<typeof useEvent>;

/** When the warning shows: the same last 5 minutes in which the clock sticker turns red. */
const WARN_BEFORE_LOCK_MS = 5 * 60_000;

/**
 * Unsaved changes are lost when the clock runs out, since the editor freezes and Save turns off.
 * So in the last minutes, a team with unsaved changes is told to save (Jerome, Dec 10).
 */
export function UnsavedWarning({ ev, dirty }: { ev: Ev; dirty: boolean }) {
  const { phase, data, now } = ev;
  const ends = data?.event.buildEndsAt ?? null;
  if (!dirty || phase !== "build" || ends === null || ends - now > WARN_BEFORE_LOCK_MS) return null;
  return (
    <div role="alert" className="panel" style={{ padding: "12px 16px", background: "var(--tomato)", fontWeight: 700 }}>
      You have unsaved changes. Save before the clock runs out.
    </div>
  );
}
