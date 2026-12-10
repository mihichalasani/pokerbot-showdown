import type { ChartConfig } from "./chartConfig";
import { styleById, styleRanges } from "./styles";

// The chart every team starts from with v2 on (Jerome, Dec 10). It is deliberately passive: it
// checks and calls with every hand, folds Nothing to a bet, and only raises with a Monster. Wins
// about 20% against the house bots, against about 16% for a random chart and 25-30% for the lesson
// charts, so following the lesson shows up clearly in a team's test results.

export const STARTER_CHART: ChartConfig = {
  kind: "chart",
  ranges: styleRanges(styleById("balanced")),
  postflop: {
    monster: { "checked-to": "check", "small-bet": "third-pot", "big-bet": "third-pot" },
    strong: { "checked-to": "check", "small-bet": "call", "big-bet": "call" },
    medium: { "checked-to": "check", "small-bet": "call", "big-bet": "call" },
    draw: { "checked-to": "check", "small-bet": "call", "big-bet": "call" },
    nothing: { "checked-to": "check", "small-bet": "fold", "big-bet": "fold" },
  },
  shortStackBB: 10,
};
