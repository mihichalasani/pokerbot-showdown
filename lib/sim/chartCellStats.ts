import type { PostflopCategory, PostflopSituation } from "../bot/chartConfig";

export interface ChartCell {
  category: PostflopCategory;
  situation: PostflopSituation;
}

export interface ChartCellStats {
  cell: ChartCell;
  decisions: number;
  netChips: number;
  chipsPerDecision: number;
  /** Bounds in chips per decision. Null when there is too little data for an interval. */
  confidence95: { lower: number; upper: number } | null;
}
