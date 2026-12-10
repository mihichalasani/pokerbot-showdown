import type { Card } from "./cards";
import type { Rng } from "./rng";
import type { StatsBook } from "./stats";

export type Street = "preflop" | "flop" | "turn" | "river";

/** Seat groups a bot picks its starting hands for. */
export type SeatGroup = "early" | "middle" | "late" | "blinds";

/** What a bot asks for. "raise" covers bets too; `to` is the bot's total for this street. */
export type Action =
  | { type: "fold" }
  | { type: "check" }
  | { type: "call" }
  | { type: "raise"; to: number };

export type ActionLabel = "fold" | "check" | "call" | "bet" | "raise";

/** Why a bot did something, shown in replays and on the projector. */
export interface Reason {
  text: string;
}

export type HandEvent =
  | { t: "ante"; p: number; amount: number }
  | { t: "blind"; p: number; amount: number }
  | { t: "deal"; street: Street; cards: Card[] }
  | { t: "act"; p: number; action: ActionLabel; amount: number; to: number; allIn: boolean; reason?: Reason }
  | { t: "show"; p: number; value: number }
  | { t: "win"; p: number; amount: number };

export interface Legal {
  toCall: number;      // chips needed to call (capped at the stack)
  canCheck: boolean;
  canRaise: boolean;
  minRaiseTo: number;  // 0 when canRaise is false. Equals maxRaiseTo for a short all-in
  maxRaiseTo: number;  // all-in
}

/** Everything a bot may look at when it acts. Other players' cards are never in here. */
export interface View {
  seat: number;
  hole: Card[];
  board: Card[];
  street: Street;
  pot: number;           // every chip put in so far, this street included
  stack: number;         // chips behind
  streetBet: number;     // chips this seat put in this street
  currentBet: number;    // highest street total so far
  bb: number;
  legal: Legal;
  position: SeatGroup;
  players: number;       // dealt into the hand
  opponents: number[];   // seats still in the hand, not counting this one
  potBeforeFirstBet: number; // pot immediately before the first bet on this street
  raises: number;        // bets and raises this street (blinds don't count)
  callers: number;       // calls since the last bet or raise this street
  aggressor: number;     // seat of the last bettor or raiser this street, -1 if none
}

export interface BotContext {
  rng: Rng;
  handNo: number;
  stats: StatsBook;
}

export interface Decision {
  action: Action;
  reason?: Reason;
  /** Groups results by what the bot decided from, such as a v2 chart square. See tagTally.ts. */
  tag?: string;
}

export type Bot = (view: View, ctx: BotContext) => Decision;
