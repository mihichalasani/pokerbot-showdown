import { type Card, RANKS } from "@/lib/poker/cards";

// Suits in the engine's order (c d h s). U+FE0E keeps them as text, never emoji.
const SUIT_GLYPHS = ["♣︎", "♦︎", "♥︎", "♠︎"];
const SUIT_NAMES = ["clubs", "diamonds", "hearts", "spades"];
const RANK_NAMES: Record<string, string> = { T: "10", J: "jack", Q: "queen", K: "king", A: "ace" };
const SIZES = {
  sm: { w: 26, h: 34, font: 12, border: 2, radius: 5 },
  md: { w: 40, h: 56, font: 18, border: 3, radius: 8 },
  lg: { w: 58, h: 80, font: 26, border: 3, radius: 10 },
};

export function PlayingCard({ card, size = "sm" }: { card: Card; size?: keyof typeof SIZES }) {
  const rank = RANKS[card >> 2];
  const suit = card & 3;
  const s = SIZES[size];
  const label = rank === "T" ? "10" : rank;
  return (
    <span
      role="img" aria-label={`${RANK_NAMES[rank] ?? rank} of ${SUIT_NAMES[suit]}`}
      style={{
        width: s.w, height: s.h, flexShrink: 0, boxSizing: "border-box", display: "inline-flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", lineHeight: 1, background: "#fff",
        border: `${s.border}px solid var(--ink)`, borderRadius: s.radius, fontWeight: 800, fontSize: s.font,
        color: suit === 1 || suit === 2 ? "var(--heart)" : "var(--ink)",
      }}
    >
      <span aria-hidden="true">{label}</span>
      <span aria-hidden="true">{SUIT_GLYPHS[suit]}</span>
    </span>
  );
}
