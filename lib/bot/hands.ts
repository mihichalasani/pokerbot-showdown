import { type Card, RANKS, rankOf, suitOf } from "../poker/cards";

// The 169 starting hands as a 13x13 grid (the standard poker chart): pairs on the diagonal,
// suited hands above it ("AKs"), offsuit below ("AKo"). Rows and columns run A down to 2.

const HIGH_FIRST = [...RANKS].reverse(); // A K Q ... 2

export const GRID: string[][] = HIGH_FIRST.map((ri, i) =>
  HIGH_FIRST.map((rj, j) => (i === j ? ri + rj : j > i ? `${ri}${rj}s` : `${rj}${ri}o`)),
);

export const ALL_HANDS: string[] = GRID.flat();
export const HAND_SET = new Set(ALL_HANDS);
export const TOTAL_COMBOS = 1326;

export function handLabel(hole: Card[]): string {
  const [a, b] = hole;
  const hi = Math.max(rankOf(a), rankOf(b));
  const lo = Math.min(rankOf(a), rankOf(b));
  if (hi === lo) return RANKS[hi] + RANKS[hi];
  return RANKS[hi] + RANKS[lo] + (suitOf(a) === suitOf(b) ? "s" : "o");
}

/** How many two-card combos a label stands for: pairs 6, suited 4, offsuit 12. */
export function combos(label: string): number {
  return label.length === 2 ? 6 : label.endsWith("s") ? 4 : 12;
}
