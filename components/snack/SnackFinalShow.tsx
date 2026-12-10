"use client";

import { useFinalPlayback, LENGTHS } from "@/components/screen/useFinalPlayback";
import { SPEEDS } from "@/lib/client/usePlayback";
import type { FinalResult } from "@/lib/server/final";
import type { Look } from "@/lib/snackLook";
import { ARCADE, ARCADE_FONT, ARCADE_TEXT } from "./arcade";
import { SnackLeaderboard } from "./SnackLeaderboard";
import { SnackTable } from "./SnackTable";

const control = { minWidth: 44, minHeight: 36, border: "none", background: ARCADE.plum, color: ARCADE.cream, font: `700 15px ${ARCADE_FONT}`, fontVariantLigatures: "none", cursor: "pointer", boxShadow: `0 3px 0 ${ARCADE.ink}` } as const;

/** The final in the Snack Squad arcade look (docs/design/snack-squad/Final.dc.html). Same playback and words as FinalShow. */
/** `looks` maps team id to the snack it picked; teams that haven't picked show their color's snack. */
export function SnackFinalShow({ final, looks }: { final: FinalResult; looks: Record<string, Look> }) {
  const { meta, logs } = final;
  const { names, colors, minutes, setMinutes, playback, revealed } = useFinalPlayback(final);
  const frame = playback.frame;
  if (!frame) return null;
  return (
    <div style={{ height: "100%", boxSizing: "border-box", padding: "16px 24px", display: "flex", flexDirection: "column", gap: 10, background: ARCADE.night, color: ARCADE.cream, ...ARCADE_TEXT }}>
      <style>{"@keyframes snack-bob{0%{transform:translateY(0)}50%{transform:translateY(-6px)}}"}</style>
      <header style={{ display: "flex", alignItems: "center", gap: 16, background: ARCADE.orange, color: ARCADE.night, padding: "6px 18px", borderBottom: `6px solid ${ARCADE.red}` }}>
        <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: 4 }}>The Final!</span>
        <span style={{ fontSize: 17 }}>Game #{(meta.featured.game + 1).toLocaleString()} · <strong>Hand {frame.handNo + 1}</strong> of {logs.length} · blinds {frame.blinds}</span>
        <span style={{ marginLeft: "auto", fontSize: 15, background: ARCADE.night, color: ARCADE.yellow, padding: "3px 10px" }}>Seed {meta.seed}</span>
      </header>

      <div style={{ flexGrow: 1, minHeight: 0, display: "flex", gap: 14, background: ARCADE.panel, border: `8px solid ${ARCADE.ink}`, padding: "4px 12px 4px 0" }}>
        <SnackTable frame={frame} names={names} colors={colors} looks={meta.featured.seats.map((team) => looks[meta.teams[team].id])} />
        <div style={{ flexGrow: 1, minWidth: 0, display: "flex", paddingTop: 8 }}>
          <SnackLeaderboard teams={meta.teams} looks={looks} checkpoints={final.checkpoints} revealed={revealed} total={meta.games} />
        </div>
      </div>

      <footer style={{ display: "flex", alignItems: "center", gap: 10, background: ARCADE.ink, padding: "8px 14px" }}>
        <span style={{ color: ARCADE.green, fontSize: 18 }}>&gt;</span>
        <div style={{ flexGrow: 1, minWidth: 0, fontSize: 17, lineHeight: 1.3, color: ARCADE.green }}>
          <strong>{playback.done ? "That's the featured game. The final standings are in!" : frame.caption}</strong>
          {frame.reason && !playback.done && <div style={{ fontSize: 14, color: ARCADE.cream }}>{frame.reason.replace(/^[^:]+: /, "")}</div>}
        </div>
        <button type="button" style={control} onClick={() => playback.jumpHand(-1)} aria-label="Previous hand">&lt;</button>
        <button type="button" style={control} onClick={playback.toggle} aria-label={playback.playing ? "Pause" : "Play"}>{playback.playing ? "||" : "▶︎"}</button>
        <button type="button" style={control} onClick={() => playback.jumpHand(1)} aria-label="Next hand">&gt;</button>
        {SPEEDS.map((speed) => (
          <button key={speed} type="button" aria-pressed={playback.speed === speed} onClick={() => playback.setSpeed(speed)} style={{ ...control, background: playback.speed === speed ? ARCADE.yellow : ARCADE.plum, color: playback.speed === speed ? ARCADE.ink : ARCADE.cream }}>{speed}x</button>
        ))}
        <select aria-label="Show length" value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} style={{ ...control, padding: "0 6px" }}>
          {LENGTHS.map((length) => <option key={length} value={length}>{length} min</option>)}
        </select>
      </footer>
    </div>
  );
}
