"use client";

import { useMemo, useState } from "react";
import { PokerTable } from "@/components/table/PokerTable";
import { SPEEDS, usePlayback } from "@/lib/client/usePlayback";
import { handFrames } from "@/lib/replay/frames";
import type { FinalResult } from "@/lib/server/final";
import { Leaderboard } from "./Leaderboard";

/** Target length of the featured game's playback. Tune in the dry run. */
const DEFAULT_MINUTES = 18;
const LENGTHS = [8, 12, 15, 18, 20, 25];

const ctl = { minWidth: 44, minHeight: 40, border: "2px solid var(--ink)", borderRadius: 10, background: "#fff", color: "var(--ink)", font: "800 14px var(--font-body), sans-serif", cursor: "pointer" } as const;

/** The featured game of the final, played back at human speed while the leaderboard counts up. */
export function FinalShow({ final }: { final: FinalResult }) {
  const { meta, logs } = final;
  const names = useMemo(() => meta.featured.seats.map((t) => meta.teams[t].name), [meta]);
  const colors = useMemo(() => meta.featured.seats.map((t) => meta.teams[t].color), [meta]);
  const frames = useMemo(() => logs.flatMap((l) => handFrames(l, names)), [logs, names]);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const pb = usePlayback(frames, minutes * 60_000);
  const f = pb.frame;
  if (!f) return null;
  const revealed = Math.round(pb.progress * meta.games);

  return (
    <div style={{ height: "100%", boxSizing: "border-box", padding: "16px 22px", display: "flex", flexDirection: "column", gap: 10 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ padding: "4px 16px", background: "var(--sun)", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 14, boxShadow: "4px 4px 0 var(--ink)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 28, transform: "rotate(-2deg)" }}>The Final!</div>
        <div style={{ fontSize: 17 }}>Game #{(meta.featured.game + 1).toLocaleString()} · <strong>Hand {f.handNo + 1}</strong> of {logs.length} · blinds {f.blinds}</div>
        <div style={{ marginLeft: "auto", fontSize: 14, opacity: 0.85 }}>Seed {meta.seed}</div>
      </header>

      <div style={{ flexGrow: 1, display: "flex", gap: 16, minHeight: 0 }}>
        <PokerTable frame={f} names={names} colors={colors} />
        <Leaderboard teams={meta.teams} checkpoints={final.checkpoints} revealed={revealed} total={meta.games} />
      </div>

      <footer style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: "#fff", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 18, boxShadow: "5px 5px 0 var(--ink)" }}>
        <span style={{ padding: "3px 10px", background: "var(--sun)", border: "2px solid var(--ink)", borderRadius: 8, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>{f.reason ? "Why?" : "Now"}</span>
        <div style={{ flexGrow: 1, minWidth: 0, fontSize: 16, lineHeight: 1.3 }}>
          <strong>{pb.done ? "That's the featured game. The final standings are in!" : f.caption}</strong>
          {f.reason && !pb.done && <div style={{ fontSize: 14 }}>{f.reason.replace(/^[^:]+: /, "")}</div>}
        </div>
        <button type="button" style={ctl} onClick={() => pb.jumpHand(-1)} aria-label="Previous hand">&lt;</button>
        <button type="button" style={ctl} onClick={pb.toggle} aria-label={pb.playing ? "Pause" : "Play"}>{pb.playing ? "||" : "▶︎"}</button>
        <button type="button" style={ctl} onClick={() => pb.jumpHand(1)} aria-label="Next hand">&gt;</button>
        {SPEEDS.map((s) => (
          <button key={s} type="button" aria-pressed={pb.speed === s} onClick={() => pb.setSpeed(s)} style={{ ...ctl, background: pb.speed === s ? "var(--blue)" : "#fff", color: pb.speed === s ? "#fff" : "var(--ink)" }}>{s}x</button>
        ))}
        <select aria-label="Show length" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} style={{ ...ctl, padding: "0 6px" }}>
          {LENGTHS.map((m) => <option key={m} value={m}>{m} min</option>)}
        </select>
      </footer>
    </div>
  );
}
