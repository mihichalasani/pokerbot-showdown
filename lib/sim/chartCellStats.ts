import type { PostflopCategory, PostflopSituation } from "../bot/chartConfig";
import type { GroupId } from "../bot/groups";
import type { SeatGroup } from "../poker/types";

export type ChartCell =
  | { grid: "unraised" | "facing-raise" | "short-stack"; seat: SeatGroup; group: GroupId }
  | { grid: "postflop"; category: PostflopCategory; situation: PostflopSituation }
  | { grid: "read"; readIndex: number };

export interface ChartCellStats {
  cell: ChartCell;
  decisions: number;
  netChips: number;
  chipsPerDecision: number;
  /** Bounds in chips per decision. Null when there is too little data for an interval. */
  confidence95: { lower: number; upper: number } | null;
}
