import type { SeatGroup } from "../poker/types";
import { ALL_HANDS, combos, TOTAL_COMBOS } from "./hands";
import { PREFLOP_EQUITY } from "./preflopEquity";

export type Paint = "raise" | "call";
/** Per seat group: hand label -> paint. A hand that isn't listed folds. */
export type Ranges = Record<SeatGroup, Record<string, Paint>>;

export const SEAT_GROUPS: SeatGroup[] = ["early", "middle", "late", "blinds"];

/** All 169 hands, best first by equity against a random hand. */
export const HANDS_BY_STRENGTH = [...ALL_HANDS].sort((a, b) => PREFLOP_EQUITY[b] - PREFLOP_EQUITY[a]);

/** The best hands that together make up `share` of all 1326 combos. */
export function topHands(share: number): string[] {
  const out: string[] = [];
  let count = 0;
  for (const h of HANDS_BY_STRENGTH) {
    if (count >= share * TOTAL_COMBOS) break;
    out.push(h);
    count += combos(h);
  }
  return out;
}

/** One seat's range: the top `raise` share of combos raise, the next `call` share calls. */
export function seatRange(raise: number, call: number): Record<string, Paint> {
  const raiseHands = new Set(topHands(raise));
  const range: Record<string, Paint> = {};
  for (const h of topHands(raise + call)) range[h] = raiseHands.has(h) ? "raise" : "call";
  return range;
}

/** Build ranges from [raise share, call share] per seat. */
export function rangesFrom(spec: Record<SeatGroup, [raise: number, call: number]>): Ranges {
  const ranges = {} as Ranges;
  for (const seat of SEAT_GROUPS) ranges[seat] = seatRange(...spec[seat]);
  return ranges;
}

/** Quick fills for one seat in the builder. */
export const RANGE_PRESETS: { name: string; raise: number; call: number }[] = [
  { name: "Tight", raise: 0.08, call: 0.04 },
  { name: "Medium", raise: 0.15, call: 0.1 },
  { name: "Loose", raise: 0.25, call: 0.2 },
];

/** Share of all combos a seat plays (raise or call). */
export function playShare(range: Record<string, Paint>): number {
  return Object.keys(range).reduce((n, h) => n + combos(h), 0) / TOTAL_COMBOS;
}
