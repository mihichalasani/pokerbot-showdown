"use client";

import { useState } from "react";
import { DEFAULT_BUILD_MINUTES, MAX_BUILD_MINUTES, MIN_BUILD_MINUTES, PHASE_NAMES } from "@/lib/event";
import { api } from "@/lib/client/api";
import { clock, type useEvent } from "@/lib/client/useEvent";

type Ev = ReturnType<typeof useEvent>;

/**
 * Asked before any button that would let teams save again once bots are locked (Jerome, Dec 10).
 * Only then does the request carry `reopen`, which the server needs before it reopens (gmAction.ts).
 */
const REOPEN_CONFIRM = "This reopens saving for every team.";
const REOPEN_CONFIRM_WITH_FINAL = "This reopens saving for every team and throws away the final you ran.";
const RESULTS_CONFIRM = "Show the results now? This reveals the winner on the projector.";

/** Move the event through its phases and run the build clock. */
export function EventControls({ ev, headers }: { ev: Ev; headers: Record<string, string> }) {
  const [minutes, setMinutes] = useState(DEFAULT_BUILD_MINUTES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data, phase, now } = ev;
  const locked = phase === "locked" || phase === "final" || phase === "results";
  const reopenConfirm = !locked ? undefined : data?.finalReady ? REOPEN_CONFIRM_WITH_FINAL : REOPEN_CONFIRM;
  /** The request for a button that reopens saving once locked: flagged, since the GM is asked first. */
  const reopening = (body: object) => (locked ? { ...body, reopen: true } : body);
  const minutesOk = Number.isFinite(minutes) && minutes >= MIN_BUILD_MINUTES && minutes <= MAX_BUILD_MINUTES;

  async function act(body: object, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/gm/event", { method: "POST", headers, json: body });
      await ev.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work");
      await ev.refresh().catch(() => { /* the next poll catches up */ }); // a refused reopen: the next click asks first
    } finally {
      setBusy(false);
    }
  }

  const ends = data?.event.buildEndsAt ?? null;
  const status =
    phase === "build" && ends ? `${clock(ends - now)} left to build`
    : phase === "locked" ? "Bots are locked"
    : phase ? PHASE_NAMES[phase] : "Loading...";
  const btn = (label: string, body: object, disabled = false, primary = false, confirmText?: string) => (
    <button type="button" className={`btn btn-small${primary ? " btn-primary" : ""}`} disabled={busy || disabled} onClick={() => void act(body, confirmText)}>{label}</button>
  );

  return (
    <section className="panel" aria-labelledby="event-h" style={{ padding: 20, display: "grid", gap: 14 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 14 }}>
        <h2 id="event-h" style={{ fontSize: 22 }}>Event</h2>
        <span role="status" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28 }}>{status}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {btn("Setup", reopening({ type: "phase", phase: "setup" }), phase === "setup", false, reopenConfirm)}
        {btn("Lessons", reopening({ type: "phase", phase: "learn" }), phase === "learn", false, reopenConfirm)}
        <span style={{ width: 8 }} />
        <label className="label" htmlFor="build-min">Build</label>
        <input id="build-min" className="input" type="number" min={MIN_BUILD_MINUTES} max={MAX_BUILD_MINUTES} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} style={{ width: 80, minHeight: 36, borderWidth: 2 }} />
        <span>min</span>
        {btn("Start build", reopening({ type: "startBuild", minutes }), !minutesOk, phase !== "build", phase === "build" ? "Restart the build clock from now?" : reopenConfirm)}
        {btn("+5 min", reopening({ type: "extend", minutes: 5 }), phase !== "build" && phase !== "locked", false, reopenConfirm)}
        {btn("Lock now", { type: "lock" }, phase !== "build", false, "Lock every bot now? Teams can't save after this.")}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {btn("Show the final", { type: "phase", phase: "final" }, !data?.finalReady || phase === "final", !!data?.finalReady && phase === "locked")}
        <span style={{ flexGrow: 1 }} />
        {btn("Reset event", { type: "reset" }, false, false, "Reset the event? This clears the clock, scrimmages and the final. Teams and their bots stay.")}
      </div>
      {/* A row of its own, away from Show the final, so a mis-click mid-show can't reveal the winner (Jerome, Dec 10). */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {btn("Show results", { type: "phase", phase: "results" }, !data?.finalReady || phase === "results", false, RESULTS_CONFIRM)}
      </div>
      {!minutesOk && <p role="alert" className="error" style={{ margin: 0 }}>Enter {MIN_BUILD_MINUTES} to {MAX_BUILD_MINUTES} minutes.</p>}
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
