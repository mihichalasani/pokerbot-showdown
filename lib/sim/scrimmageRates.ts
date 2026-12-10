import { type PercentRange, percentRange } from "./winRate";

// Scrimmage places with the same luck range as a practice run. Two neighbouring places are too close
// to call when their ranges overlap: luck alone could have swapped them.

export interface PlaceRange extends PercentRange {
  /** Ranges overlap with the place above (false for 1st). */
  tooCloseToAbove: boolean;
}

export function scrimmageRates(standings: { wins: number }[], games: number): PlaceRange[] {
  const ranges = standings.map((place) => percentRange(place.wins, games));
  return ranges.map((range, index) => ({ ...range, tooCloseToAbove: index > 0 && range.highest >= ranges[index - 1].lowest }));
}
