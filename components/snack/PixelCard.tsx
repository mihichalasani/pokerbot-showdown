import { type Card, RANKS } from "@/lib/poker/cards";
import { ARCADE } from "./arcade";

const SUIT_GLYPHS = ["♣︎", "♦︎", "♥︎", "♠︎"];
const SUIT_NAMES = ["clubs", "diamonds", "hearts", "spades"];
const SIZES = { sm: { w: 24, h: 32, font: 12 }, lg: { w: 46, h: 64, font: 24 } };

/** A square-cornered arcade card; with no card, an empty slot. */
export function PixelCard({ card, size = "sm" }: { card?: Card; size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  const box = { width: s.w, height: s.h, flexShrink: 0, boxShadow: `0 ${size === "lg" ? 4 : 2}px 0 ${ARCADE.ink}` } as const;
  if (card === undefined) return <span style={{ ...box, background: ARCADE.plum }} />;
  const rank = RANKS[card >> 2];
  const suit = card & 3;
  return (
    <span
      role="img" aria-label={`${rank === "T" ? "10" : rank} of ${SUIT_NAMES[suit]}`}
      style={{
        ...box, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", lineHeight: 1,
        background: ARCADE.cream, color: suit === 1 || suit === 2 ? ARCADE.cardRed : ARCADE.ink, fontWeight: 700, fontSize: s.font,
      }}
    >
      <span aria-hidden="true">{rank === "T" ? "10" : rank}</span>
      <span aria-hidden="true" style={{ fontSize: s.font * 0.8 }}>{SUIT_GLYPHS[suit]}</span>
    </span>
  );
}
