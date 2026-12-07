import { ACE, rankOf, suitOf, type Card } from "../poker/cards";
import { categoryOf, evaluate, madeHandKey } from "../poker/evaluate";
import type { PostflopCategory } from "./chartConfig";

const TWO_PAIR = 2;
const QUEEN = ACE - 2;
const FLUSH_DRAW_CARDS = 4;
const OPEN_STRAIGHT_DRAW_RANKS = 4;

export function chartCategory(hole: readonly Card[], board: readonly Card[]): PostflopCategory {
  const cards = [...hole, ...board];
  const hand = evaluate(cards);
  if (categoryOf(hand) >= TWO_PAIR && madeHandKey(hand) > madeHandKey(evaluate(board))) return "monster";

  const boardRanks = board.map(rankOf);
  const topRank = Math.max(...boardRanks);
  const bottomRank = Math.min(...boardRanks);
  const [first, second] = hole.map(rankOf);
  if (first === second) return first > topRank ? "strong" : "medium";
  if (first === topRank || second === topRank) {
    const kicker = first === topRank ? second : first;
    return kicker >= QUEEN ? "strong" : "medium";
  }
  const matchesMiddle = (rank: number) => rank > bottomRank && boardRanks.includes(rank);
  if (matchesMiddle(first) || matchesMiddle(second)) return "medium";
  if (board.length === 5) return "nothing";
  return hasDraw(hole, boardRanks, cards) ? "draw" : "nothing";
}

function hasDraw(hole: readonly Card[], boardRanks: number[], cards: Card[]): boolean {
  const suits = cards.map(suitOf);
  if (hole.some((held) => suits.filter((suit) => suit === suitOf(held)).length === FLUSH_DRAW_CARDS)) {
    return true;
  }
  const ranks = new Set(cards.map(rankOf));
  // A 2-low run can use ace below it, and a king-high run can use ace above it.
  for (let low = 0; low + OPEN_STRAIGHT_DRAW_RANKS - 1 < ACE; low++) {
    const run = Array.from({ length: OPEN_STRAIGHT_DRAW_RANKS }, (_, offset) => low + offset);
    if (run.every((rank) => ranks.has(rank)) && run.some((rank) => !boardRanks.includes(rank))) return true;
  }
  return false;
}
