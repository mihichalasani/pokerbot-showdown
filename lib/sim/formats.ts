// How many games each kind of series plays. One 8-bot tournament takes about 10 ms
// (`npm run sim`), so even the final is seconds of compute. Every series ranks by most wins.

/** The final. At 2,000 games the ranking held across seeds; only near-identical configs swapped. */
export const FINAL_GAMES = 2000;

/** A team's test run against house bots. Enough that one lucky game doesn't mislead. About 1 s. */
export const TEST_GAMES = 100;

/** A scrimmage between every team's saved bot during build time. */
export const SCRIMMAGE_GAMES = 200;
