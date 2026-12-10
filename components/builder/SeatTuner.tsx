"use client";

import { useState } from "react";
import { PlayingCard } from "@/components/PlayingCard";
import { type Choice, dealtText, groupState, HAND_GROUPS, type HandGroup, setGroup } from "@/lib/bot/groups";
import { playShare, type Ranges, SEAT_GROUPS } from "@/lib/bot/ranges";
import { parseCards } from "@/lib/poker/cards";
import type { SeatGroup } from "@/lib/poker/types";
import { CHOICES, choiceOf, pct, SEAT_ABOUT, SEAT_NAMES } from "./choices";

type SeatRange = Ranges[SeatGroup];
interface Props {
  ranges: Ranges;
  onSeat: (seat: SeatGroup, fn: (range: SeatRange) => SeatRange) => void;
}

function GroupRow({ g, state, onPick }: { g: HandGroup; state: Choice | "mixed"; onPick: (c: Choice) => void }) {
  return (
    <div
      role="group" aria-label={g.name}
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "6px 8px", border: "2px solid var(--ink)", borderRadius: 12, background: state === "mixed" ? "var(--tint-cool)" : choiceOf(state).tint }}
    >
      <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>{parseCards(g.cards).map((c) => <PlayingCard key={c} card={c} />)}</div>
      <div style={{ flex: "1 1 150px", minWidth: 0, lineHeight: 1.25 }}>
        <strong style={{ fontSize: 15 }}>{g.name}</strong>
        <div className="muted" style={{ fontSize: 12 }}>
          {state === "mixed" ? "Mixed: some of these raise, call or fold. Pick one to set them all." : `${g.examples} · dealt about ${dealtText(g)}`}
        </div>
      </div>
      <div style={{ display: "flex", border: "2px solid var(--ink)", borderRadius: 10, overflow: "hidden", flexShrink: 0 }}>
        {CHOICES.map((c, i) => (
          <button
            key={c.value} type="button" aria-pressed={state === c.value} onClick={() => onPick(c.value)}
            style={{
              minWidth: 54, minHeight: 36, border: 0, borderLeft: i ? "2px solid var(--ink)" : 0, cursor: "pointer",
              font: "700 13px var(--font-body), sans-serif", background: state === c.value ? c.color : "var(--paper)", color: state === c.value ? c.text : "var(--muted)",
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Fine-tuning: one Raise/Call/Fold choice per hand group, for one seat at a time. */
export function SeatTuner({ ranges, onSeat }: Props) {
  const [seat, setSeat] = useState<SeatGroup>("late");
  const range = ranges[seat];

  return (
    <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
      <div role="group" aria-label="Seat" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
        {SEAT_GROUPS.map((s) => (
          <button
            key={s} type="button" aria-pressed={s === seat} onClick={() => setSeat(s)} className="btn btn-small"
            style={{ display: "grid", lineHeight: 1.15, padding: "6px 4px", background: s === seat ? "var(--tomato)" : "var(--paper)", boxShadow: s === seat ? "var(--shadow-sm)" : "none" }}
          >
            <span>{SEAT_NAMES[s]}</span>
            <span style={{ fontSize: 12, fontWeight: 500 }}>{pct(playShare(ranges[s]))} of hands</span>
          </button>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 14 }}><strong>{SEAT_NAMES[seat]} seat:</strong> {SEAT_ABOUT[seat]}</p>

      <ul aria-label="What the choices mean" style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 6, fontSize: 13 }}>
        {CHOICES.map((c) => (
          <li key={c.value} style={{ padding: "2px 8px", border: "2px solid var(--ink)", borderRadius: 8, background: c.color, color: c.text }}>
            <strong>{c.label}:</strong> {c.means}
          </li>
        ))}
      </ul>

      <div style={{ display: "grid", gap: 6 }}>
        <span className="label">Strongest hands at the top</span>
        {HAND_GROUPS.map((g) => (
          <GroupRow key={g.id} g={g} state={groupState(range, g)} onPick={(c) => onSeat(seat, (r) => setGroup(r, g, c))} />
        ))}
      </div>

      <select
        className="select" aria-label="Copy another seat's hands" value=""
        onChange={(e) => { const from = e.target.value as SeatGroup; if (from) onSeat(seat, () => ({ ...ranges[from] })); }}
        style={{ justifySelf: "start", minHeight: 36, borderWidth: 2, fontSize: 14 }}
      >
        <option value="">Copy another seat&apos;s hands here...</option>
        {SEAT_GROUPS.filter((s) => s !== seat).map((s) => <option key={s} value={s}>Copy from {SEAT_NAMES[s]}</option>)}
      </select>
    </div>
  );
}
