import { chartCategory } from "@/lib/bot/chartCategory";
import type { PostflopCategory } from "@/lib/bot/chartConfig";
import { parseCards } from "@/lib/poker/cards";

// One example hand per chart row for the "Your strategy chart" lesson. The row each one lands in
// is worked out by the real engine (chartCategory), and test/chartLesson.test.ts checks it.

export const EXAMPLE_BOARD = "Kd 8c 2h";

export const ROW_EXAMPLES: { hole: string; label: string; expected: PostflopCategory }[] = [
  { hole: "Ks 8s", label: "king, eight", expected: "monster" },
  { hole: "As Kh", label: "ace, king", expected: "strong" },
  { hole: "Qs 8h", label: "queen, eight", expected: "medium" },
  { hole: "9h 6h", label: "nine, six of hearts", expected: "draw" },
  { hole: "7s 4d", label: "seven, four", expected: "nothing" },
];

/** The row the engine puts a hand in, on a board. The draw example needs a board with two hearts. */
export const DRAW_BOARD = "Kh 8h 2c";
export const boardFor = (expected: PostflopCategory) => (expected === "draw" ? DRAW_BOARD : EXAMPLE_BOARD);
export const rowOf = (hole: string, board: string): PostflopCategory => chartCategory(parseCards(hole), parseCards(board));
