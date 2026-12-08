import type { View } from "../poker/types";
import type { PostflopSituation, SizedAction } from "./chartConfig";

const BET_SIZE: Record<SizedAction, number> = {
  "third-pot": 1 / 3,
  "two-thirds-pot": 2 / 3,
  "full-pot": 1,
};

export function chartSituation(view: View): PostflopSituation {
  if (view.legal.toCall === 0) return "checked-to";
  // A raise over the first bet counts as a big bet, whatever its size.
  if (view.raises > 1) return "big-bet";
  return view.currentBet * 2 <= view.potBeforeFirstBet ? "small-bet" : "big-bet";
}

/** Requested street total before normalizing to the hand's legal limits. */
export function chartRaiseTo(action: SizedAction, view: View): number {
  const potAfterCall = view.pot + view.legal.toCall;
  return view.currentBet + Math.round(potAfterCall * BET_SIZE[action]);
}
