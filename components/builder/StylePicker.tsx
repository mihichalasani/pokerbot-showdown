import { handsText } from "@/lib/bot/groups";
import { averageShare, BOT_STYLES, type BotStyle, type StyleId, styleRanges } from "@/lib/bot/styles";

const card = (on: boolean) => ({
  display: "grid", gap: 2, alignContent: "start", textAlign: "left" as const, padding: "10px 12px", minHeight: 0,
  border: "2px solid var(--ink)", borderRadius: 14, cursor: "pointer", font: "inherit", color: on ? "var(--ink)" : "var(--text)",
  background: on ? "var(--sun)" : "var(--paper)", boxShadow: on ? "var(--shadow-sm)" : "none",
});

/** Picky, Balanced or Loose: one click sets all four seats. "Custom" shows once a seat was changed by hand. */
export function StylePicker({ current, onPick }: { current: StyleId | null; onPick: (s: BotStyle) => void }) {
  return (
    <div role="radiogroup" aria-label="How picky your bot is" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
      {BOT_STYLES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={current === s.id} onClick={() => onPick(s)} style={card(current === s.id)}>
          <strong style={{ fontSize: 17 }}>{s.name}</strong>
          <span style={{ fontSize: 13, lineHeight: 1.3 }}>{s.blurb}</span>
          <span className="muted" style={{ fontSize: 12 }}>About {handsText(averageShare(styleRanges(s)))}</span>
        </button>
      ))}
      {current === null && (
        <div role="radio" aria-checked="true" aria-disabled="true" style={{ ...card(true), cursor: "default" }}>
          <strong style={{ fontSize: 17 }}>Custom</strong>
          <span style={{ fontSize: 13, lineHeight: 1.3 }}>You changed seats by hand. Picking a style replaces those changes.</span>
        </div>
      )}
    </div>
  );
}
