import type { ChartConfig } from "./chartConfig";
import { styleById, styleRanges } from "./styles";

// The chart every team starts from with v2 on. Like the v1 starter, it is deliberately decent,
// not good: it plays its strong hands sensibly but never bluffs and calls too much with Medium.

export const STARTER_CHART: ChartConfig = {
  kind: "chart",
  ranges: styleRanges(styleById("balanced")),
  postflop: {
    monster: { "checked-to": "two-thirds-pot", "small-bet": "call", "big-bet": "call" },
    strong: { "checked-to": "two-thirds-pot", "small-bet": "call", "big-bet": "call" },
    medium: { "checked-to": "check", "small-bet": "call", "big-bet": "call" },
    draw: { "checked-to": "check", "small-bet": "call", "big-bet": "fold" },
    nothing: { "checked-to": "check", "small-bet": "fold", "big-bet": "fold" },
  },
  shortStackBB: 10,
};
