import type { Card } from "../poker/cards";
import { handName } from "../poker/evaluate";
import type { HandLog } from "../poker/tournament";
import type { HandEvent, Street } from "../poker/types";

// Turns a hand log into snapshots for playback: one frame per action, deal, showdown and payout.

export interface SeatView {
  inHand: boolean;
  stack: number;
  bet: number;        // put in on this street
  folded: boolean;
  allIn: boolean;
  tag: string;        // last action, like "CALL" or "RAISE 300"
  cards: Card[];
  shown?: string;     // hand name at showdown
  won?: number;
}

export type FrameKind = "start" | "act" | "deal" | "show" | "win";

export interface Frame {
  kind: FrameKind;
  handNo: number;
  blinds: string;     // "200/400" or "200/400, ante 40"
  button: number;
  street: Street;
  board: Card[];
  pot: number;        // every chip put in this hand so far
  seats: SeatView[];
  actor: number;      // seat that just acted, -1 for none
  caption: string;
  reason?: string;
}

const STREET_CAPTIONS: Record<Street, string> = { preflop: "Before the flop", flop: "The flop", turn: "The turn", river: "The river" };

function tagFor(e: Extract<HandEvent, { t: "act" }>): string {
  if (e.allIn && e.action !== "fold" && e.action !== "check") return "ALL-IN";
  return e.action === "bet" ? `BET ${e.to}` : e.action === "raise" ? `RAISE ${e.to}` : e.action.toUpperCase();
}

function captionFor(name: string, e: Extract<HandEvent, { t: "act" }>): string {
  const allIn = e.allIn ? " (all-in)" : "";
  if (e.action === "fold") return `${name} folds`;
  if (e.action === "check") return `${name} checks`;
  if (e.action === "call") return `${name} calls ${e.amount}${allIn}`;
  return `${name} ${e.action === "bet" ? "bets" : "raises to"} ${e.to}${allIn}`;
}

export function handFrames(log: HandLog, names: string[]): Frame[] {
  const seats: SeatView[] = log.stacks.map((s, i) => ({ inHand: s > 0, stack: s, bet: 0, folded: false, allIn: false, tag: "", cards: log.hole[i] }));
  const blinds = `${log.sb}/${log.bb}${log.ante ? `, ante ${log.ante}` : ""}`;
  let street: Street = "preflop";
  const board: Card[] = [];
  let pot = 0;
  const frames: Frame[] = [];
  const snap = (kind: FrameKind, caption: string, actor = -1, reason?: string) =>
    frames.push({ kind, handNo: log.handNo, blinds, button: log.button, street, board: [...board], pot, seats: seats.map((s) => ({ ...s })), actor, caption, reason });
  const pay = (p: number, amount: number, toBet: boolean) => {
    seats[p].stack -= amount;
    pot += amount;
    if (toBet) seats[p].bet += amount;
    if (seats[p].stack === 0) seats[p].allIn = true;
  };

  let started = false;
  log.events.forEach((e, i) => {
    const next = log.events[i + 1];
    if (e.t === "ante") pay(e.p, e.amount, false);
    else if (e.t === "blind") { pay(e.p, e.amount, true); seats[e.p].tag = e.amount ? `BLIND ${e.amount}` : ""; }
    if ((e.t === "ante" || e.t === "blind") && next?.t !== "ante" && next?.t !== "blind" && !started) {
      started = true;
      snap("start", `Hand ${log.handNo + 1} · blinds ${blinds}`);
    }
    if (e.t === "act") {
      if (e.action === "fold") seats[e.p].folded = true;
      else pay(e.p, e.amount, true);
      seats[e.p].tag = tagFor(e);
      snap("act", captionFor(names[e.p], e), e.p, e.reason?.text);
    } else if (e.t === "deal") {
      street = e.street;
      board.push(...e.cards);
      for (const s of seats) { s.bet = 0; if (!s.folded && !s.allIn) s.tag = ""; }
      snap("deal", STREET_CAPTIONS[e.street]);
    } else if (e.t === "show") {
      seats[e.p].shown = handName(e.value);
      if (next?.t !== "show") snap("show", "Showdown");
    } else if (e.t === "win") {
      seats[e.p].won = (seats[e.p].won ?? 0) + e.amount;
      seats[e.p].stack += e.amount;
      if (next?.t !== "win") {
        pot = 0;
        for (const s of seats) s.bet = 0;
        const winners = seats.flatMap((s, p) => (s.won ? [`${names[p]} wins ${s.won}${s.shown ? ` with ${s.shown.toLowerCase()}` : ""}`] : []));
        snap("win", winners.join(", "));
      }
    }
  });
  return frames;
}

/** How long each kind of frame stays up, relative to an action. Payouts linger so the room can react. */
export const FRAME_WEIGHT: Record<FrameKind, number> = { start: 1, act: 1, deal: 1.3, show: 1.6, win: 2.4 };
