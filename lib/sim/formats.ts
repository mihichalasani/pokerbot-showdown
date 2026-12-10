// Game counts for each series. Every series ranks by most wins.

/** The final. More games reduce the effect of any one set of deals on the standings. */
export const FINAL_GAMES = 20_000;

/** A team's test run against house bots. Split across the series worker pool. */
export const TEST_GAMES = 500;

/**
 * A scrimmage between every team's saved bot during build time. 2,000 games (Jerome, Dec 10) keeps
 * the luck range around 2 points either way, and takes about 2 s on the projector laptop.
 */
export const SCRIMMAGE_GAMES = 2_000;
