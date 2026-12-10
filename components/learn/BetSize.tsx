"use client";

import { useState } from "react";
import { SliderField } from "@/components/builder/SliderField";

const POT = 400;

/** Drag the bet size; see the bet, and the pot odds it gives whoever has to call it. */
export function BetSize() {
  const [size, setSize] = useState(66);
  const bet = Math.round((POT * size) / 100);
  const need = bet / (POT + 2 * bet);
  return (
    <div style={{ display: "grid", gap: 12, padding: 16, border: "2px solid var(--ink)", borderRadius: 16, background: "var(--paper)" }}>
      <strong>The pot is {POT}</strong>
      <SliderField label="Bet size" value={size} min={25} max={150} step={5} format={(v) => `${v}% of pot`} onChange={setSize} />
      <div role="status" style={{ display: "flex", flexWrap: "wrap", gap: "6px 24px" }}>
        <span>Your bot bets <strong style={{ fontSize: 22, color: "var(--accent-text)" }}>{bet}</strong></span>
        <span>A caller needs to win <strong style={{ fontSize: 22, color: "var(--accent-text)" }}>{Math.round(need * 100)}%</strong> of the time ({bet} / {POT + 2 * bet})</span>
      </div>
    </div>
  );
}
