import type { ChartConfig, PostflopChart } from "./chartConfig";
import { STARTER_CHART } from "./chartStarter";

// Charts a team would build by following the "Your strategy chart" lesson: bet and raise your
// best hands, keep Medium hands cheap, give up on Nothing when someone bets, and don't pay a big
// bet to chase a Draw. The skill test checks that these beat random charts (scripts/skill-test.ts).

const BY_THE_LESSON: PostflopChart = {
  monster: { "checked-to": "two-thirds-pot", "small-bet": "two-thirds-pot", "big-bet": "call" },
  strong: { "checked-to": "two-thirds-pot", "small-bet": "call", "big-bet": "call" },
  medium: { "checked-to": "third-pot", "small-bet": "call", "big-bet": "fold" },
  draw: { "checked-to": "third-pot", "small-bet": "call", "big-bet": "fold" },
  nothing: { "checked-to": "check", "small-bet": "fold", "big-bet": "fold" },
};

const PUSHY: PostflopChart = {
  ...BY_THE_LESSON,
  monster: { "checked-to": "full-pot", "small-bet": "full-pot", "big-bet": "all-in" },
  strong: { "checked-to": "full-pot", "small-bet": "two-thirds-pot", "big-bet": "call" },
};

const CAREFUL: PostflopChart = {
  ...BY_THE_LESSON,
  medium: { "checked-to": "check", "small-bet": "call", "big-bet": "fold" },
  draw: { "checked-to": "check", "small-bet": "call", "big-bet": "fold" },
};

export const LESSON_CHARTS: { name: string; config: ChartConfig }[] = [
  { name: "By the lesson", config: { ...STARTER_CHART, postflop: BY_THE_LESSON, shortStackBB: 15 } },
  { name: "Pushy", config: { ...STARTER_CHART, postflop: PUSHY, shortStackBB: 15 } },
  { name: "Careful", config: { ...STARTER_CHART, postflop: CAREFUL, shortStackBB: 10 } },
];
