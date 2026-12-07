// Two-sided standard normal critical value for 95% coverage.
const CONFIDENCE_Z = 1.959963984540054;

export interface WinRateInterval {
  lower: number;
  upper: number;
  /** Larger distance from the observed rate to either bound, for a symmetric ± display. */
  margin: number;
}

/** Wilson score interval, in fractions of one. It stays bounded even at zero or all wins. */
export function winRateInterval(wins: number, games: number): WinRateInterval {
  const rate = wins / games;
  const adjustment = CONFIDENCE_Z ** 2 / games;
  const center = (rate + adjustment / 2) / (1 + adjustment);
  const halfWidth = (CONFIDENCE_Z / (1 + adjustment)) *
    Math.sqrt((rate * (1 - rate) + adjustment / 4) / games);
  const lower = wins === 0 ? 0 : Math.max(0, center - halfWidth);
  const upper = wins === games ? 1 : Math.min(1, center + halfWidth);
  return { lower, upper, margin: Math.max(rate - lower, upper - rate) };
}
