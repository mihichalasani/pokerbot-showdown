"use client";

import { useState } from "react";
import { SliderField } from "@/components/builder/SliderField";

/** Drag the pot and the bet; see what share of the time a call has to win. */
export function PotOdds() {
  const [pot, setPot] = useState(300);
  const [bet, setBet] = useState(100);
  const total = pot + bet + bet; // the pot, their bet, and your call
  const need = bet / total;
  return (
    <div style={{ display: "grid", gap: 12, padding: 16, border: "2px solid var(--ink)", borderRadius: 16, background: "var(--paper)" }}>
      <strong>Pot odds calculator</strong>
      <SliderField label="Pot before the bet" value={pot} min={20} max={2000} step={20} format={(v) => `${v}`} onChange={setPot} />
      <SliderField label="Their bet (what you must call)" value={bet} min={10} max={2000} step={10} format={(v) => `${v}`} onChange={setBet} />
      <div role="status" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "baseline" }}>
        <span style={{ fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 34, color: "var(--accent-text)" }}>{Math.round(need * 100)}%</span>
        <span>You call {bet} to win a pot of {total}, so the call needs to win {bet} / {total} = {Math.round(need * 100)}% of the time.</span>
      </div>
    </div>
  );
}
