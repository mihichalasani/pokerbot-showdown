import { type PostflopCategory, type PostflopSituation, POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS } from "./chartConfig";

/** One square of the post-flop chart. */
export interface ChartSquare {
  category: PostflopCategory;
  situation: PostflopSituation;
}

/** The tag the chart bot puts on a decision, so results can be grouped by square. */
export const squareTag = (square: ChartSquare) => `${square.category} ${square.situation}`;

/** Every square, in chart order. */
export const ALL_SQUARES: ChartSquare[] = POSTFLOP_CATEGORIES.flatMap((category) =>
  POSTFLOP_SITUATIONS.map((situation) => ({ category, situation })));
