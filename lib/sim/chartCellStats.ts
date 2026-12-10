import { ALL_SQUARES, type ChartSquare, squareTag } from "../bot/chartSquare";
import type { TagTally } from "../poker/tagTally";

// What each chart square won or lost in a practice run (Jerome, Dec 10): the average result of
// the hands where it was used, in big blinds, plus how many hands that was. A hand counts once
// for each square it used, so squares don't add up to the bot's total.

/** Fewer uses than this and a square's average is called "could be luck" (Jerome, Dec 10). */
export const MIN_USES_TO_TELL = 30;
/** 1.96 standard errors either side covers 95% of the luck in an average. */
const Z_95 = 1.96;

export interface ChartCellStats {
  square: ChartSquare;
  uses: number;
  averageBB: number;
  /** 95% margin of error of the average. Null with fewer than 2 uses. */
  marginBB: number | null;
  /** Used fewer than 30 times, or the margin of error includes zero. */
  couldBeLuck: boolean;
}

export function squareStats(tally: TagTally): ChartCellStats[] {
  return ALL_SQUARES.map((square) => {
    const totals = tally[squareTag(square)] ?? { uses: 0, totalBB: 0, totalSquaredBB: 0 };
    const { uses } = totals;
    const averageBB = uses ? totals.totalBB / uses : 0;
    const variance = uses > 1 ? Math.max(0, (totals.totalSquaredBB - uses * averageBB * averageBB) / (uses - 1)) : null;
    const marginBB = variance === null ? null : Z_95 * Math.sqrt(variance / uses);
    const couldBeLuck = uses < MIN_USES_TO_TELL || marginBB === null || Math.abs(averageBB) <= marginBB;
    return { square, uses, averageBB, marginBB, couldBeLuck };
  });
}
