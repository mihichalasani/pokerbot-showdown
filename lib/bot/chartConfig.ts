import type { SeatGroup } from "../poker/types";
import type { Choice, GroupId } from "./groups";

export type PreflopGrid<Action extends string> = Record<SeatGroup, Record<GroupId, Action>>;

export type OpeningAction = Choice;
export type FacingRaiseAction = "re-raise" | "call" | "fold";
export type ShortStackAction = "all-in" | "fold";
export type ShortStackThreshold = 10 | 15 | 20;

export type PostflopCategory = "monster" | "strong" | "medium" | "draw" | "nothing";
export type PostflopSituation = "checked-to" | "small-bet" | "big-bet" | "facing-raise";

export type PostflopAction =
  | "check-or-fold"
  | "call"
  | "third-pot"
  | "two-thirds-pot"
  | "full-pot"
  | "all-in";

/** A pair means choose either action with equal probability. */
export type PostflopChoice = PostflopAction | readonly [PostflopAction, PostflopAction];
export type PostflopChart = Record<PostflopCategory, Record<PostflopSituation, PostflopChoice>>;

export type OpponentType = "folds-a-lot" | "calls-a-lot" | "bets-a-lot" | "rarely-bluffs";

export interface ChartRead {
  opponent: OpponentType;
  category: PostflopCategory;
  situation: PostflopSituation;
  choice: PostflopChoice;
}

export interface ChartConfig {
  kind: "chart";
  preflop: {
    unraised: PreflopGrid<OpeningAction>;
    facingRaise: PreflopGrid<FacingRaiseAction>;
  };
  postflop: PostflopChart;
  tightenMultiway: boolean;
  shortStack: {
    threshold: ShortStackThreshold;
    grid: PreflopGrid<ShortStackAction>;
  };
  reads: ChartRead[];
}
