import type { Card } from "./cards";

// Best 5-card hand out of 5 to 7 cards, as one number where bigger wins.
// Layout: category in bits 20-23, then up to five ranks (4 bits each, high first).
// Hot path in every simulation, so it reuses module-level buffers and never allocates.

export const CATEGORY_NAMES = [
  "High card", "Pair", "Two pair", "Three of a kind", "Straight",
  "Flush", "Full house", "Four of a kind", "Straight flush",
] as const;

// Ranks that make up the hand, excluding tie-breaking kickers. A flush uses all five.
const MADE_RANK_COUNTS = [0, 1, 2, 1, 1, 5, 2, 1, 1] as const;

const counts = new Int8Array(13);
const suitMasks = new Int32Array(4);
const suitCounts = new Int8Array(4);

/** Highest rank of a 5-in-a-row in a 13-bit rank mask, or -1. Handles the A-2-3-4-5 wheel. */
function straightHigh(mask: number): number {
  const ext = (mask << 1) | ((mask >> 12) & 1); // bit 0 is the ace played low
  for (let hi = 13; hi >= 4; hi--) {
    if (((ext >> (hi - 4)) & 31) === 31) return hi - 1;
  }
  return -1;
}

/** The top n ranks in mask, packed into n nibbles (highest first), zero padded. */
function topRanks(mask: number, n: number): number {
  let v = 0;
  let got = 0;
  for (let r = 12; r >= 0 && got < n; r--) {
    if (mask & (1 << r)) {
      v = (v << 4) | r;
      got++;
    }
  }
  return v << (4 * (n - got));
}

export function evaluate(cards: ArrayLike<Card>, n: number = cards.length): number {
  counts.fill(0);
  suitMasks.fill(0);
  suitCounts.fill(0);
  let all = 0;
  for (let i = 0; i < n; i++) {
    const r = cards[i] >> 2;
    const s = cards[i] & 3;
    counts[r]++;
    suitMasks[s] |= 1 << r;
    suitCounts[s]++;
    all |= 1 << r;
  }

  // With 7 cards or fewer, a flush can't coexist with quads or a full house, so check it first.
  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] >= 5) {
      const sf = straightHigh(suitMasks[s]);
      if (sf >= 0) return (8 << 20) | (sf << 16);
      return (5 << 20) | topRanks(suitMasks[s], 5);
    }
  }

  let quad = -1, trip1 = -1, trip2 = -1, pair1 = -1, pair2 = -1;
  for (let r = 12; r >= 0; r--) {
    const c = counts[r];
    if (c === 4) quad = r;
    else if (c === 3) { if (trip1 < 0) trip1 = r; else if (trip2 < 0) trip2 = r; }
    else if (c === 2) { if (pair1 < 0) pair1 = r; else if (pair2 < 0) pair2 = r; }
  }

  if (quad >= 0) return (7 << 20) | (quad << 16) | (topRanks(all & ~(1 << quad), 1) << 12);
  if (trip1 >= 0 && (trip2 >= 0 || pair1 >= 0)) {
    return (6 << 20) | (trip1 << 16) | (Math.max(trip2, pair1) << 12);
  }
  const st = straightHigh(all);
  if (st >= 0) return (4 << 20) | (st << 16);
  if (trip1 >= 0) return (3 << 20) | (trip1 << 16) | (topRanks(all & ~(1 << trip1), 2) << 8);
  if (pair2 >= 0) {
    const kick = topRanks(all & ~(1 << pair1) & ~(1 << pair2), 1);
    return (2 << 20) | (pair1 << 16) | (pair2 << 12) | (kick << 8);
  }
  if (pair1 >= 0) return (1 << 20) | (pair1 << 16) | (topRanks(all & ~(1 << pair1), 3) << 4);
  return topRanks(all, 5);
}

export const categoryOf = (value: number) => value >> 20;
export const handName = (value: number) => CATEGORY_NAMES[value >> 20];

export function madeHandKey(value: number): number {
  const category = categoryOf(value);
  const kickerBits = 20 - 4 * MADE_RANK_COUNTS[category];
  return (value >> kickerBits) << kickerBits;
}
