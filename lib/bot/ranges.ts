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

/** Build ranges from [raise share, call share] per seat: the top hands raise, the next band calls. */
export function rangesFrom(spec: Record<SeatGroup, [raise: number, call: number]>): Ranges {
  const ranges = {} as Ranges;
  for (const seat of SEAT_GROUPS) {
    const [raise, call] = spec[seat];
    const raiseHands = new Set(topHands(raise));
    ranges[seat] = {};
    for (const h of topHands(raise + call)) ranges[seat][h] = raiseHands.has(h) ? "raise" : "call";
  }
  return ranges;
}

/** Share of all combos a seat plays (raise or call). */
export function playShare(range: Record<string, Paint>): number {
  return Object.keys(range).reduce((n, h) => n + combos(h), 0) / TOTAL_COMBOS;
}
