import type { Ranges } from "./ranges";

// The v2 bot a team builds: the existing starting-hands grid, one action for each square of the
// post-flop chart, and a short-stack limit. See docs/decisions/0004 and 0005.

export const POSTFLOP_CATEGORIES = ["monster", "strong", "medium", "draw", "nothing"] as const;
export type PostflopCategory = (typeof POSTFLOP_CATEGORIES)[number];

/** A raise after a bet uses the big-bet column (decided by Jerome, Dec 8). */
export const POSTFLOP_SITUATIONS = ["checked-to", "small-bet", "big-bet"] as const;
export type PostflopSituation = (typeof POSTFLOP_SITUATIONS)[number];

export const SIZED_ACTIONS = ["third-pot", "two-thirds-pot", "full-pot"] as const;
export type SizedAction = (typeof SIZED_ACTIONS)[number];
export type PostflopAction = "check" | "fold" | "call" | SizedAction | "all-in";

/** Nobody owes chips when checked to, so Check replaces both Fold and Call in that column. */
const CHECKED_TO_ACTIONS = ["check", ...SIZED_ACTIONS, "all-in"] as const satisfies readonly PostflopAction[];
const FACING_BET_ACTIONS = ["fold", "call", ...SIZED_ACTIONS, "all-in"] as const satisfies readonly PostflopAction[];

export function actionsFor(situation: PostflopSituation): readonly PostflopAction[] {
  return situation === "checked-to" ? CHECKED_TO_ACTIONS : FACING_BET_ACTIONS;
}

export type PostflopChart = Record<PostflopCategory, Record<PostflopSituation, PostflopAction>>;

/** At or below this many big blinds the bot goes all-in with its playable hands and folds the rest. */
export const SHORT_STACK_CHOICES = [10, 15, 20] as const;
export type ShortStackBB = (typeof SHORT_STACK_CHOICES)[number];

export interface ChartConfig {
  kind: "chart";
  ranges: Ranges;
  postflop: PostflopChart;
  shortStackBB: ShortStackBB;
}
