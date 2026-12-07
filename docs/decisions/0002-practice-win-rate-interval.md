# 0002. Practice win rates use a Wilson score interval

**Status:** Accepted · **Date:** 2026-12-07

## Context

One practice test can give a misleading win rate. Each seeded tournament contributes one win or loss for the player's bot. A test needs one interval calculated from all 500 tournaments, even when the pool runs them in separate workers.

## Decision

Merge the finish counts before calculating a two-sided 95% Wilson score interval. Return the observed win rate, both bounds and the larger distance from the observed rate to either bound for a symmetric ± display.

## Consequences

The interval remains bounded and nonzero at zero or all wins. A 100-win test out of 500 has a win rate of 20% and bounds of about 16.7% to 23.7%. The symmetric margin is about 3.7 percentage points. The interval describes sampling variation against this field. Reusing the same seeded deals makes repeated runs reproducible.
