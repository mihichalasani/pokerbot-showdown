"use client";

import { useState } from "react";
import type { SampleGame as Sample } from "@/lib/sim/testRun";
import { ChipChart, ordinal } from "./ChipChart";
import { HandReplay } from "./HandReplay";

/** One game from the test run: your chips over time, the hands that hurt most, and a replay of any hand. */
export function SampleGame({ s }: { s: Sample }) {
  const played = s.chips.length - 1; // hands you were dealt into
  const [pick, setPick] = useState(s.worst[0] ?? 0);
  const index = Math.min(pick, s.logs.length - 1);
  return (
    <section className="panel" aria-labelledby="sample-h" style={{ padding: 20, display: "grid", gap: 14 }}>
      <h2 id="sample-h" style={{ fontSize: 22 }}>Watch a game: you finished {ordinal(s.place)}</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <div style={{ flex: "1 1 260px", minWidth: 0 }}>
          <ChipChart chips={s.chips} worst={s.worst} place={s.place} />
        </div>
        <div style={{ flex: "1 1 260px", display: "grid", gap: 8, alignContent: "start" }}>
          <div className="label">Hands where you lost the most</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {s.worst.length === 0 && <span className="muted">You never lost a big pot in this game.</span>}
            {s.worst.map((i) => (
              <button key={i} type="button" className="btn btn-small" aria-pressed={i === index} onClick={() => setPick(i)} style={{ background: i === index ? "var(--sun)" : "var(--paper)", color: i === index ? "var(--ink)" : "var(--text)" }}>
                Hand {s.logs[i].handNo + 1} ({s.chips[i + 1] - s.chips[i]})
              </button>
            ))}
          </div>
          <label className="label" htmlFor="any-hand">Or pick any hand</label>
          <select id="any-hand" className="select" value={index} onChange={(e) => setPick(Number(e.target.value))}>
            {s.logs.slice(0, played).map((l, i) => <option key={i} value={i}>Hand {l.handNo + 1}</option>)}
          </select>
        </div>
      </div>
      <HandReplay log={s.logs[index]} names={s.names} colors={s.colors} you={s.you} />
    </section>
  );
}
