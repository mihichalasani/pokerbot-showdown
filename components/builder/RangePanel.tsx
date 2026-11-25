"use client";

import { useId, useState } from "react";
import { PlayingCard } from "@/components/PlayingCard";
import { type Choice, GROUP_PRESETS, groupState, HAND_GROUPS, type HandGroup, rangeFromGroups, setGroup } from "@/lib/bot/groups";
import { type Paint, playShare, type Ranges, SEAT_GROUPS } from "@/lib/bot/ranges";
import { parseCards } from "@/lib/poker/cards";
import type { SeatGroup } from "@/lib/poker/types";
import { HelpButton, HelpPanel } from "./Help";

type SeatRange = Record<string, Paint>;
interface Props {
  ranges: Ranges;
  onChange: (seat: SeatGroup, fn: (range: SeatRange) => SeatRange) => void;
}

const SEAT_NAMES: Record<SeatGroup, string> = { early: "Early", middle: "Middle", late: "Late", blinds: "Blinds" };
const CHOICES: { value: Choice; label: string; on: string }[] = [
  { value: "raise", label: "Raise", on: "var(--tomato)" },
  { value: "call", label: "Call", on: "var(--sun)" },
  { value: "fold", label: "Fold", on: "var(--fold)" },
];
const ROW_BG: Record<Choice | "mixed", string> = { raise: "#ffe7e1", call: "#fff8e1", fold: "var(--paper)", mixed: "#eef1ff" };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const raises = (range: SeatRange) => playShare(Object.fromEntries(Object.entries(range).filter(([, p]) => p === "raise")));

function GroupRow({ g, state, onPick }: { g: HandGroup; state: Choice | "mixed"; onPick: (c: Choice) => void }) {
  return (
    <div role="group" aria-label={g.name} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "6px 8px", border: "2px solid var(--ink)", borderRadius: 12, background: ROW_BG[state] }}>
      <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>{parseCards(g.cards).map((c) => <PlayingCard key={c} card={c} />)}</div>
      <div style={{ flex: "1 1 150px", minWidth: 0, lineHeight: 1.25 }}>
        <strong style={{ fontSize: 15 }}>{g.name}</strong>
        <div className="muted" style={{ fontSize: 12 }}>{state === "mixed" ? "Mixed: some of these raise, call or fold. Pick one to set them all." : g.examples}</div>
      </div>
      <div style={{ display: "flex", border: "2px solid var(--ink)", borderRadius: 10, overflow: "hidden", flexShrink: 0 }}>
        {CHOICES.map((c, i) => (
          <button
            key={c.value} type="button" aria-pressed={state === c.value} onClick={() => onPick(c.value)}
            style={{
              minWidth: 54, minHeight: 36, border: 0, borderLeft: i ? "2px solid var(--ink)" : 0, cursor: "pointer",
              font: "700 13px var(--font-body), sans-serif", background: state === c.value ? c.on : "var(--paper)", color: state === c.value ? "var(--ink)" : "var(--muted)",
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Seat tabs, then one Raise/Call/Fold choice per hand group for that seat. */
export function RangePanel({ ranges, onChange }: Props) {
  const [seat, setSeat] = useState<SeatGroup>("late");
  const [help, setHelp] = useState(false);
  const helpId = useId();
  const range = ranges[seat];

  return (
    <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 style={{ fontSize: 19 }}>Before the flop</h3>
        <HelpButton topic="ranges" open={help} onClick={() => setHelp((o) => !o)} controls={helpId} />
      </div>
      {help && <HelpPanel topic="ranges" id={helpId} />}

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

      <p style={{ margin: 0, fontSize: 14 }}>
        Starting hands your bot plays from the <strong>{SEAT_NAMES[seat].toLowerCase()}</strong> seat: {pct(playShare(range))} of hands, raising with {pct(raises(range))}.
      </p>
      <div style={{ display: "grid", gap: 6 }}>
        {HAND_GROUPS.map((g) => (
          <GroupRow key={g.id} g={g} state={groupState(range, g)} onPick={(c) => onChange(seat, (r) => setGroup(r, g, c))} />
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", fontSize: 14 }}>
        <span className="label">Fill:</span>
        {GROUP_PRESETS.map((p) => (
          <button key={p.name} type="button" className="btn btn-small" onClick={() => onChange(seat, () => rangeFromGroups(p.choices))}>
            {p.name} ({pct(playShare(rangeFromGroups(p.choices)))})
          </button>
        ))}
        <select
          className="select" aria-label="Copy another seat's hands" value=""
          onChange={(e) => { const from = e.target.value as SeatGroup; if (from) onChange(seat, () => ({ ...ranges[from] })); }}
          style={{ minHeight: 36, borderWidth: 2, fontSize: 14 }}
        >
          <option value="">Copy from...</option>
          {SEAT_GROUPS.filter((s) => s !== seat).map((s) => <option key={s} value={s}>{SEAT_NAMES[s]}</option>)}
        </select>
        <button type="button" className="btn btn-small" onClick={() => onChange(seat, () => ({}))}>Fold everything</button>
      </div>
    </div>
  );
}
