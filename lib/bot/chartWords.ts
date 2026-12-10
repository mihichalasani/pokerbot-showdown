import type { PostflopAction, PostflopCategory, PostflopSituation } from "./chartConfig";

// The chart's words, defined once. The builder shows the labels; replay reasons use the phrases.
// Labels are the ones Jerome approved on Dec 8.

export const CATEGORY_LABELS: Record<PostflopCategory, string> = {
  monster: "MONSTER", strong: "STRONG", medium: "MEDIUM", draw: "DRAW", nothing: "NOTHING",
};

export const SITUATION_LABELS: Record<PostflopSituation, string> = {
  "checked-to": "CHECKED TO YOU", "small-bet": "SMALL BET", "big-bet": "BIG BET",
};

/** Phrases for replay reasons: "Strong hand checked to you, so the chart says bet 2/3 pot". */
export const CATEGORY_WORDS: Record<PostflopCategory, string> = {
  monster: "Monster", strong: "Strong", medium: "Medium", draw: "Draw", nothing: "Nothing",
};
export const SITUATION_WORDS: Record<PostflopSituation, string> = {
  "checked-to": "checked to you", "small-bet": "facing a small bet", "big-bet": "facing a big bet",
};

/** In the checked-to column a sized action is a bet; facing a bet it is a raise. */
export function actionLabel(action: PostflopAction, situation: PostflopSituation): string {
  const verb = situation === "checked-to" ? "BET" : "RAISE";
  switch (action) {
    case "check": return "CHECK";
    case "fold": return "FOLD";
    case "call": return "CALL";
    case "third-pot": return `${verb} 1/3`;
    case "two-thirds-pot": return `${verb} 2/3`;
    case "full-pot": return "POT";
    case "all-in": return "ALL IN";
  }
}
