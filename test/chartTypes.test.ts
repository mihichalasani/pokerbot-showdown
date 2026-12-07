import assert from "node:assert/strict";
import { test } from "node:test";
import type { ChartConfig, PostflopChoice } from "../lib/bot/chartConfig";
import type { ChartCellStats } from "../lib/sim/chartCellStats";
import type { TestResult } from "../lib/sim/testRun";

const bluff = ["check-or-fold", "two-thirds-pot"] as const satisfies PostflopChoice;
const read: ChartConfig["reads"][number] = {
  opponent: "folds-a-lot", category: "nothing", situation: "checked-to", choice: bluff,
};

const folds = {
  bigPairs: "fold", midPairs: "fold", smallPairs: "fold", bigAces: "fold",
  smallAcesSuited: "fold", smallAcesMixed: "fold", highCards: "fold",
  suitedConnectors: "fold", rest: "fold",
} as const;
const preflop = { early: folds, middle: folds, late: folds, blinds: folds };
const postflopRow = {
  "checked-to": "check-or-fold",
  "small-bet": "check-or-fold",
  "big-bet": "check-or-fold",
  "facing-raise": "check-or-fold",
} as const;

const chart = {
  kind: "chart",
  preflop: { unraised: preflop, facingRaise: preflop },
  postflop: {
    monster: postflopRow,
    strong: postflopRow,
    medium: postflopRow,
    draw: postflopRow,
    nothing: { ...postflopRow, "checked-to": bluff },
  },
  tightenMultiway: true,
  shortStack: { threshold: 15, grid: preflop },
  reads: [read],
} satisfies ChartConfig;

const report: NonNullable<TestResult["cellStats"]> = [
  {
    cell: { grid: "facing-raise", seat: "late", group: "bigAces" },
    decisions: 1,
    netChips: -40,
    chipsPerDecision: -40,
    confidence95: null,
  },
  {
    cell: { grid: "postflop", category: "nothing", situation: "checked-to" },
    decisions: 50,
    netChips: 150,
    chipsPerDecision: 3,
    confidence95: { lower: 1.2, upper: 4.8 },
  },
] satisfies ChartCellStats[];

test("chart reads, mixed choices and cell results round-trip as data", () => {
  const payload = { chart, report };
  assert.deepEqual(JSON.parse(JSON.stringify(payload)), payload);
});
