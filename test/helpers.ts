import type { Card } from "../lib/poker/cards";
import { parseCards } from "../lib/poker/cards";
import { Hand } from "../lib/poker/hand";
import type { Action } from "../lib/poker/types";

/** A deck that deals the given hole cards and board, matching Hand's deal order. Unset cards are filler. */
export function stackedDeck(stacks: number[], button: number, holes: Record<number, string>, board = ""): Card[] {
  const n = stacks.length;
  const order: number[] = [];
  for (let k = 0; k < n; k++) if (stacks[(button + k) % n] > 0) order.push((button + k) % n);
  const want = new Map(Object.entries(holes).map(([s, c]) => [Number(s), parseCards(c)]));
  const boardCards = parseCards(board);
  const used = new Set([...[...want.values()].flat(), ...boardCards]);
  const filler = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c));
  const deck: Card[] = [];
  for (let round = 0; round < 2; round++) {
    for (let k = 1; k <= order.length; k++) deck.push(want.get(order[k % order.length])?.[round] ?? filler.shift()!);
  }
  deck.push(...boardCards, ...filler);
  return deck;
}

export function newHand(stacks: number[], button: number, holes: Record<number, string> = {}, board = "", sb = 10, bb = 20, ante = 0) {
  return new Hand({ stacks, button, sb, bb, ante, deck: stackedDeck(stacks, button, holes, board) });
}

type Step = "f" | "x" | "c" | number;
const toAction = (s: Step): Action =>
  s === "f" ? { type: "fold" } : s === "x" ? { type: "check" } : s === "c" ? { type: "call" } : { type: "raise", to: s };

/** Play [seat, action] pairs, checking that each seat really is the one to act. */
export function play(hand: Hand, ...steps: [number, Step][]): void {
  for (const [seat, step] of steps) {
    if (hand.toAct !== seat) throw new Error(`expected seat ${seat} to act, got ${hand.toAct} on ${hand.street}`);
    hand.act(toAction(step));
  }
}

export const chips = (hand: Hand) => hand.stacks.reduce((a, b) => a + b, 0);
