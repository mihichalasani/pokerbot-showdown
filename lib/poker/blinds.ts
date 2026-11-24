// Tournament structure. Blinds rise by hand count, not by clock, so a simulated game and its
// projector playback match exactly. Tune with `npm run sim` (hands per game) and
// `npm run structure` (compares candidate structures against a fold-everything bot).

export const STARTING_STACK = 1500;
export const HANDS_PER_LEVEL = 10;

/** Safety cap. If a game somehow runs this long, the rest are ranked by stack. */
export const MAX_HANDS = 600;

export interface Level {
  sb: number;
  bb: number;
  ante: number; // per player per hand, 0 for none
}

const BLIND_STEPS: [sb: number, bb: number][] = [
  [10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400],
  [300, 600], [400, 800], [600, 1200], [800, 1600], [1000, 2000], [1500, 3000], [2000, 4000],
  [3000, 6000], [5000, 10000],
];

/** Blinds only, no antes. */
export const NO_ANTES: Level[] = BLIND_STEPS.map(([sb, bb]) => ({ sb, bb, ante: 0 }));

/** The same blinds with an ante of `share` x the big blind, starting at level index `fromLevel`. */
export function withAntes(schedule: Level[], fromLevel: number, share: number): Level[] {
  return schedule.map((l, i) => ({ ...l, ante: i >= fromLevel ? Math.max(1, Math.round(l.bb * share)) : 0 }));
}

/** The schedule games use. */
export const BLINDS: Level[] = NO_ANTES;

export function blindsAt(handNo: number, handsPerLevel = HANDS_PER_LEVEL, schedule = BLINDS): Level {
  return schedule[Math.min(Math.floor(handNo / handsPerLevel), schedule.length - 1)];
}
