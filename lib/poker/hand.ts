import type { Card } from "./cards";
import { evaluate } from "./evaluate";
import { seatGroup } from "./position";
import { settle } from "./pots";
import type { Action, HandEvent, Legal, Reason, Street, View } from "./types";

export interface HandSetup {
  stacks: number[]; // chips per seat; seats with 0 sit out
  button: number;   // seat of the dealer button (must have chips)
  sb: number;
  bb: number;
  ante?: number;    // dead money every dealt player puts in before the blinds
  deck: Card[];     // a shuffled 52-card deck, dealt from the front
}

const NEXT_STREET: Record<Street, Street | null> = { preflop: "flop", flop: "turn", turn: "river", river: null };
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * One hand of no-limit Hold'em. Owns the rules: blinds, action order, min-raises, short all-ins
 * that don't reopen betting, side pots and showdown. Call act() until `done`.
 */
export class Hand {
  readonly n: number;
  readonly order: number[]; // dealt seats, button first
  readonly sbSeat: number;
  readonly bbSeat: number;
  readonly startStacks: number[];
  readonly hole: Card[][];
  stacks: number[];
  board: Card[] = [];
  street: Street = "preflop";
  folded: boolean[];
  allIn: boolean[];
  streetBet: number[];
  total: number[];
  toAct = -1;
  done = false;
  events: HandEvent[] = [];
  private acted: boolean[];
  private actedAt: number[]; // currentBet when the seat last acted, for the reopen rule
  private currentBet = 0;
  private potBeforeFirstBet = 0;
  private lastRaise: number; // size of the last full raise: the minimum raise increment
  private raises = 0;
  private callers = 0;
  private aggressor = -1;
  private deckPos = 0;

  constructor(private readonly setup: HandSetup) {
    const { stacks, button, sb, bb } = setup;
    this.n = stacks.length;
    this.startStacks = stacks.slice();
    this.stacks = stacks.slice();
    this.order = [];
    for (let k = 0; k < this.n; k++) if (stacks[(button + k) % this.n] > 0) this.order.push((button + k) % this.n);
    if (stacks[button] <= 0 || this.order.length < 2) throw new Error("need a funded button and 2+ players");
    const zeros = () => stacks.map(() => 0);
    this.folded = stacks.map(() => false);
    this.allIn = stacks.map(() => false);
    this.acted = stacks.map(() => false);
    this.streetBet = zeros();
    this.total = zeros();
    this.actedAt = zeros();
    this.hole = stacks.map(() => []);
    const len = this.order.length;
    for (let round = 0; round < 2; round++) for (let k = 1; k <= len; k++) this.hole[this.order[k % len]].push(this.draw());

    const headsUp = len === 2;
    this.sbSeat = headsUp ? this.order[0] : this.order[1];
    this.bbSeat = headsUp ? this.order[1] : this.order[2];
    // Antes are dead money: they count toward the pot (and side pots) but not toward anyone's bet.
    if (setup.ante) {
      for (const s of this.order) {
        const amount = Math.min(this.stacks[s], setup.ante);
        this.stacks[s] -= amount;
        this.total[s] += amount;
        if (this.stacks[s] === 0) this.allIn[s] = true;
        this.events.push({ t: "ante", p: s, amount });
      }
    }
    this.post(this.sbSeat, sb);
    this.post(this.bbSeat, bb);
    this.currentBet = bb; // a short big blind still makes everyone call the full amount
    this.lastRaise = bb;
    this.advanceFrom(headsUp ? this.sbSeat : this.nextSeat(this.bbSeat));
  }

  get pot(): number {
    return sum(this.total);
  }

  legal(): Legal {
    const i = this.toAct;
    const owed = this.currentBet - this.streetBet[i];
    const maxTo = this.streetBet[i] + this.stacks[i];
    const reopened = !this.acted[i] || this.currentBet - this.actedAt[i] >= this.lastRaise;
    const canRaise = maxTo > this.currentBet && reopened && this.othersCanAct(i);
    return {
      toCall: Math.min(owed, this.stacks[i]),
      canCheck: owed === 0,
      canRaise,
      minRaiseTo: canRaise ? Math.min(this.currentBet + this.lastRaise, maxTo) : 0,
      maxRaiseTo: canRaise ? maxTo : 0,
    };
  }

  view(): View {
    const i = this.toAct;
    return {
      seat: i, hole: this.hole[i], board: this.board.slice(), street: this.street, pot: this.pot,
      stack: this.stacks[i], streetBet: this.streetBet[i], currentBet: this.currentBet, bb: this.setup.bb,
      legal: this.legal(), position: seatGroup(this.order, i, this.sbSeat, this.bbSeat), players: this.order.length,
      opponents: this.order.filter((s) => s !== i && !this.folded[s]),
      raises: this.raises, callers: this.callers, aggressor: this.aggressor,
      potBeforeFirstBet: this.potBeforeFirstBet,
    };
  }

  /** Apply a legal action for the seat in `toAct`. Throws on an illegal one (see normalize()). */
  act(a: Action, reason?: Reason): void {
    if (this.done) throw new Error("hand is over");
    const i = this.toAct;
    const legal = this.legal();
    const before = this.currentBet;
    let paid = 0;
    if (a.type === "fold") {
      this.folded[i] = true;
    } else if (a.type === "check") {
      if (!legal.canCheck) throw new Error(`seat ${i} can't check`);
    } else if (a.type === "call") {
      if (legal.toCall === 0) throw new Error(`seat ${i} has nothing to call`);
      paid = legal.toCall;
      this.put(i, paid);
      this.callers++;
    } else {
      const ok = legal.canRaise && a.to >= legal.minRaiseTo && a.to <= legal.maxRaiseTo;
      if (!ok) throw new Error(`seat ${i} can't raise to ${a.to}`);
      const increment = a.to - this.currentBet;
      paid = a.to - this.streetBet[i];
      if (before === 0) this.potBeforeFirstBet = this.pot;
      this.put(i, paid);
      if (increment >= this.lastRaise) this.lastRaise = increment; // a full raise; short all-ins don't count
      this.currentBet = a.to;
      this.raises++;
      this.callers = 0;
      this.aggressor = i;
    }
    this.acted[i] = true;
    this.actedAt[i] = this.currentBet;
    const label = a.type === "raise" && before === 0 ? "bet" : a.type;
    this.events.push({ t: "act", p: i, action: label, amount: paid, to: this.streetBet[i], allIn: this.allIn[i], ...(reason ? { reason } : {}) });

    const live = this.order.filter((s) => !this.folded[s]);
    if (live.length === 1) return this.finish(live[0]);
    this.advanceFrom(this.nextSeat(i));
  }

  private needsToAct(s: number): boolean {
    if (this.folded[s] || this.allIn[s]) return false;
    if (this.streetBet[s] < this.currentBet) return true;
    return !this.acted[s] && this.othersCanAct(s);
  }

  private othersCanAct(s: number): boolean {
    return this.order.some((o) => o !== s && !this.folded[o] && !this.allIn[o]);
  }

  /** Give the action to the first seat (starting at `from`) that still has to act, or end the street. */
  private advanceFrom(from: number): void {
    const start = this.order.indexOf(from);
    for (let k = 0; k < this.order.length; k++) {
      const s = this.order[(start + k) % this.order.length];
      if (this.needsToAct(s)) { this.toAct = s; return; }
    }
    this.endStreet();
  }

  private endStreet(): void {
    const next = NEXT_STREET[this.street];
    if (!next) return this.showdown();
    this.street = next;
    const cards = Array.from({ length: next === "flop" ? 3 : 1 }, () => this.draw());
    this.board.push(...cards);
    this.events.push({ t: "deal", street: next, cards });
    this.streetBet.fill(0);
    this.acted.fill(false);
    this.actedAt.fill(0);
    this.currentBet = 0;
    this.potBeforeFirstBet = 0;
    this.lastRaise = this.setup.bb;
    this.raises = 0;
    this.callers = 0;
    this.aggressor = -1;
    this.advanceFrom(this.nextSeat(this.order[0])); // first live seat left of the button
  }

  private showdown(): void {
    const values = this.total.map(() => -1);
    for (const s of this.order) {
      if (this.folded[s]) continue;
      values[s] = evaluate([...this.hole[s], ...this.board]);
      this.events.push({ t: "show", p: s, value: values[s] });
    }
    const leftOfButton = [...this.order.slice(1), this.order[0]];
    const awards = settle(this.total, this.folded, values, leftOfButton);
    awards.forEach((amount, s) => {
      if (amount > 0) {
        this.stacks[s] += amount;
        this.events.push({ t: "win", p: s, amount });
      }
    });
    this.done = true;
    this.toAct = -1;
  }

  /** Everyone else folded: the last player takes every chip in, uncalled bet included. */
  private finish(winner: number): void {
    const amount = this.pot;
    this.stacks[winner] += amount;
    this.events.push({ t: "win", p: winner, amount });
    this.done = true;
    this.toAct = -1;
  }

  private put(s: number, amount: number): void {
    this.stacks[s] -= amount;
    this.streetBet[s] += amount;
    this.total[s] += amount;
    if (this.stacks[s] === 0) this.allIn[s] = true;
  }

  private post(s: number, blind: number): void {
    const amount = Math.min(this.stacks[s], blind);
    this.put(s, amount);
    this.events.push({ t: "blind", p: s, amount });
  }

  private nextSeat(s: number): number {
    return this.order[(this.order.indexOf(s) + 1) % this.order.length];
  }

  private draw(): Card {
    return this.setup.deck[this.deckPos++];
  }
}
