import { handsText } from "@/lib/bot/groups";
import type { Ranges } from "@/lib/bot/ranges";
import { averageShare, TOO_FEW_HANDS, TOO_MANY_HANDS } from "@/lib/bot/styles";
import { pct } from "./choices";

const SCALE = 0.5; // the right end of the bar: half of all hands
const at = (share: number) => `${Math.min(100, (share / SCALE) * 100)}%`;

function verdict(share: number): { text: string; warn: boolean } {
  if (share === 0) return { warn: true, text: "Your bot folds every hand, so it can never win. Pick a style above." };
  if (share < TOO_FEW_HANDS) return { warn: true, text: "Folding this much, the blinds slowly eat your chips. The final counts wins, so your bot has to play some hands." };
  if (share < 0.15) return { warn: false, text: "On the picky side: it loses little, but it has to win the pots it does play." };
  if (share <= 0.3) return { warn: false, text: "A normal amount for a bot." };
  if (share <= TOO_MANY_HANDS) return { warn: false, text: "On the loose side: more pots, more risk." };
  return { warn: true, text: "Playing this many, weak hands lose big pots after the flop." };
}

/** How often the bot plays, in plain words, with a bar that shows the sensible middle. */
export function PlayMeter({ ranges }: { ranges: Ranges }) {
  const share = averageShare(ranges);
  const v = verdict(share);
  return (
    <div style={{ display: "grid", gap: 6, padding: "10px 12px", border: "2px solid var(--ink)", borderRadius: 14, background: "var(--paper)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "2px 10px" }}>
        <strong style={{ fontSize: 16 }}>{share > 0 ? `Your bot plays about ${handsText(share)}` : "Your bot plays no hands"}</strong>
        <span className="muted" style={{ fontSize: 13 }}>{pct(share)} of hands, all seats</span>
      </div>
      <div
        role="meter" aria-label="Share of hands your bot plays" aria-valuemin={0} aria-valuemax={SCALE * 100} aria-valuenow={Math.round(share * 100)}
        style={{ position: "relative", height: 14, border: "2px solid var(--ink)", borderRadius: 999, background: "var(--fold)", overflow: "hidden" }}
      >
        <div style={{ position: "absolute", top: 0, bottom: 0, left: at(TOO_FEW_HANDS), right: `calc(100% - ${at(TOO_MANY_HANDS)})`, background: "var(--tint-band)" }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, width: 4, marginLeft: -2, left: at(share), background: "var(--ink)" }} />
      </div>
      <div className="muted" style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
        <span>Plays very few</span>
        <span>Plays lots</span>
      </div>
      <p role="status" style={{ margin: 0, fontSize: 14, fontWeight: v.warn ? 700 : 400, color: v.warn ? "var(--warn-text)" : "var(--text)" }}>{v.text}</p>
    </div>
  );
}
