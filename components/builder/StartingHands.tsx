"use client";

import { useId, useState } from "react";
import type { Ranges } from "@/lib/bot/ranges";
import { type BotStyle, styleOf, styleRanges } from "@/lib/bot/styles";
import { DealTester } from "./DealTester";
import { HelpButton, HelpPanel } from "./Help";
import { PlayMeter } from "./PlayMeter";
import { SeatTuner } from "./SeatTuner";
import { StylePicker } from "./StylePicker";

interface Props {
  ranges: Ranges;
  onChange: (fn: (r: Ranges) => Ranges) => void;
}

/**
 * Which hands the bot plays before the flop. Beginners pick a style and stop there; the meter and
 * "Deal another hand" show what that means. Seat-by-seat fine-tuning is folded away underneath.
 */
export function StartingHands({ ranges, onChange }: Props) {
  const current = styleOf(ranges);
  const [tuning, setTuning] = useState(current === null);
  const [undo, setUndo] = useState<{ ranges: Ranges; style: string } | null>(null);
  const [help, setHelp] = useState(false);
  const helpId = useId();
  const tuneId = useId();

  function pick(s: BotStyle) {
    setUndo(current === null ? { ranges, style: s.name } : null);
    onChange(() => styleRanges(s));
  }

  return (
    <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 style={{ fontSize: 19 }}>Before the flop</h3>
        <HelpButton topic="ranges" open={help} onClick={() => setHelp((o) => !o)} controls={helpId} />
      </div>
      {help && <HelpPanel topic="ranges" id={helpId} />}

      <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>How picky is your bot about its two cards?</p>
      <StylePicker current={current} onPick={pick} />
      {undo && (
        <p role="status" style={{ margin: 0, fontSize: 14 }}>
          Switched to {undo.style}.{" "}
          <button type="button" className="btn btn-small" onClick={() => { const back = undo.ranges; setUndo(null); onChange(() => back); }}>
            Bring back my custom hands
          </button>
        </p>
      )}
      <PlayMeter ranges={ranges} />
      <DealTester ranges={ranges} />

      <button
        type="button" className="btn btn-small" aria-expanded={tuning} aria-controls={tuneId}
        onClick={() => setTuning((t) => !t)} style={{ justifySelf: "start" }}
      >
        {tuning ? "Hide fine-tuning" : "Fine-tune by seat (optional)"}
      </button>
      {tuning && (
        <div id={tuneId}>
          <SeatTuner ranges={ranges} onSeat={(seat, fn) => { setUndo(null); onChange((r) => ({ ...r, [seat]: fn(r[seat]) })); }} />
        </div>
      )}
    </div>
  );
}
