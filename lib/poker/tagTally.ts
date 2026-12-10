// Results grouped by the tag a bot attached to its decisions (for v2, the chart square). A hand
// counts once for every tag the seat used in it (Jerome, Dec 10), so a Draw that turns into
// something else still gets credit. Results are in big blinds so rising blinds don't skew them.

export interface TagTotals {
  uses: number;
  totalBB: number;
  totalSquaredBB: number; // for the spread, and so the margin of error
}

export type TagTally = Record<string, TagTotals>;

export function addHand(tally: TagTally, tag: string, resultBB: number): void {
  const totals = (tally[tag] ??= { uses: 0, totalBB: 0, totalSquaredBB: 0 });
  totals.uses++;
  totals.totalBB += resultBB;
  totals.totalSquaredBB += resultBB * resultBB;
}

export function mergeTally(into: TagTally, from: TagTally): void {
  for (const [tag, totals] of Object.entries(from)) {
    const target = (into[tag] ??= { uses: 0, totalBB: 0, totalSquaredBB: 0 });
    target.uses += totals.uses;
    target.totalBB += totals.totalBB;
    target.totalSquaredBB += totals.totalSquaredBB;
  }
}
