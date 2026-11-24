"use client";

import { useId, useState } from "react";
import { type Paint, playShare, RANGE_PRESETS, type Ranges, SEAT_GROUPS, seatRange } from "@/lib/bot/ranges";
import type { Feature } from "@/lib/lessons";
import type { SeatGroup } from "@/lib/poker/types";
import { Gate } from "./Gate";
import { HelpButton, HelpPanel } from "./Help";
import { RangeGrid, type Tool } from "./RangeGrid";

const SEAT_NAMES: Record<SeatGroup, string> = { early: "Early", middle: "Middle", late: "Late", blinds: "Blinds" };
const TOOLS: { tool: Tool; label: string; swatch: string }[] = [
  { tool: "raise", label: "Raise", swatch: "var(--tomato)" },
  { tool: "call", label: "Call", swatch: "var(--sun)" },
  { tool: "fold", label: "Fold", swatch: "var(--fold)" },
];
const pct = (x: number) => `${Math.round(x * 100)}%`;

interface Props {
  ranges: Ranges;
  onPaint: (seat: SeatGroup, hand: string, paint: Tool) => void;
  onSetRange: (seat: SeatGroup, range: Record<string, Paint>) => void;
  unlocked: Set<Feature>;
}

/** Seat tabs, paint tools, quick fills and the grid for one seat. Seats and painting unlock with lessons 2 and 3. */
export function RangePanel({ ranges, onPaint, onSetRange, unlocked }: Props) {
  const [seat, setSeat] = useState<SeatGroup>("late");
  const [tool, setTool] = useState<Tool>("raise");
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

      <Gate feature="seats" unlocked={unlocked}>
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
      </Gate>

      <Gate feature="grid" unlocked={unlocked} center>
      <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <span className="label">Paint:</span>
        {TOOLS.map((t) => (
          <button
            key={t.tool} type="button" aria-pressed={tool === t.tool} onClick={() => setTool(t.tool)} className="btn btn-small"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, background: tool === t.tool ? "var(--sky)" : "var(--paper)", boxShadow: tool === t.tool ? "var(--shadow-sm)" : "none" }}
          >
            <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, border: "2px solid var(--ink)", background: t.swatch }} />
            {t.label}
          </button>
        ))}
      </div>

      <RangeGrid range={range} tool={tool} onPaint={(hand, paint) => onPaint(seat, hand, paint)} />

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", fontSize: 14 }}>
        <span className="label">Fill:</span>
        {RANGE_PRESETS.map((p) => (
          <button key={p.name} type="button" className="btn btn-small" onClick={() => onSetRange(seat, seatRange(p.raise, p.call))}>
            {p.name} ({pct(p.raise + p.call)})
          </button>
        ))}
        <select
          className="select" aria-label="Copy another seat's range" value=""
          onChange={(e) => { if (e.target.value) onSetRange(seat, { ...ranges[e.target.value as SeatGroup] }); }}
          style={{ minHeight: 36, borderWidth: 2, fontSize: 14 }}
        >
          <option value="">Copy from...</option>
          {SEAT_GROUPS.filter((s) => s !== seat).map((s) => <option key={s} value={s}>{SEAT_NAMES[s]}</option>)}
        </select>
        <button type="button" className="btn btn-small" onClick={() => onSetRange(seat, {})}>Clear</button>
      </div>
      </div>
      </Gate>
    </div>
  );
}
