import type { Action, Bot, Decision, View } from "../poker/types";
import { chartCategory } from "./chartCategory";
import type { ChartConfig, PostflopAction, PostflopCategory, PostflopSituation } from "./chartConfig";
import { chartRaiseTo, chartSituation } from "./chartSituation";
import { decide, preflop } from "./configBot";

// The v2 team bot. Before the flop it reads the starting-hands grid, like the v1 bot. After the
// flop it sorts its hand and the betting into one chart square and does what that square says.

export const CATEGORY_WORDS: Record<PostflopCategory, string> = {
  monster: "Monster", strong: "Strong", medium: "Medium", draw: "Draw", nothing: "Nothing",
};
export const SITUATION_WORDS: Record<PostflopSituation, string> = {
  "checked-to": "checked to you", "small-bet": "facing a small bet", "big-bet": "facing a big bet",
};

function actionWords(action: PostflopAction, situation: PostflopSituation): string {
  const verb = situation === "checked-to" ? "bet" : "raise";
  switch (action) {
    case "check": return "check";
    case "fold": return "fold";
    case "call": return "call";
    case "third-pot": return `${verb} 1/3 pot`;
    case "two-thirds-pot": return `${verb} 2/3 pot`;
    case "full-pot": return `${verb} the pot`;
    case "all-in": return "go all-in";
  }
}

function wanted(action: PostflopAction, view: View): Action {
  switch (action) {
    case "check": return { type: "check" };
    case "fold": return { type: "fold" };
    case "call": return { type: "call" };
    case "all-in": return { type: "raise", to: view.legal.maxRaiseTo };
    default: return { type: "raise", to: chartRaiseTo(action, view) };
  }
}

export function postflopFromChart(config: ChartConfig, view: View): Decision {
  const category = chartCategory(view.hole, view.board);
  const situation = chartSituation(view);
  const action = config.postflop[category][situation];
  const because = `${CATEGORY_WORDS[category]} hand ${SITUATION_WORDS[situation]}, so the chart says ${actionWords(action, situation)}`;
  return decide(view, wanted(action, view), because);
}

export function chartBot(config: ChartConfig): Bot {
  const shortStack = { limitBB: config.shortStackBB, includesLimit: true };
  return (view) => (view.street === "preflop" ? preflop(config.ranges, shortStack, view) : postflopFromChart(config, view));
}
