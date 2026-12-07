import type { View } from "../poker/types";
import type { PostflopSituation } from "./chartConfig";

const BET_SIZE = {
  "third-pot": 1 / 3,
  "two-thirds-pot": 2 / 3,
  "full-pot": 1,
} as const;

type SizedAction = keyof typeof BET_SIZE;

export function chartSituation(view: View): PostflopSituation {
  if (view.legal.toCall === 0) return "checked-to";
  if (view.raises > 1) return "facing-raise";
  return view.currentBet * 2 <= view.potBeforeFirstBet ? "small-bet" : "big-bet";
}

/** Requested street total before normalizing to the hand's legal limits. */
export function chartRaiseTo(action: SizedAction, view: View): number {
  const potAfterCall = view.pot + view.legal.toCall;
  return view.currentBet + Math.round(potAfterCall * BET_SIZE[action]);
}
