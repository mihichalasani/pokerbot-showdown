import type { Action, HandEvent, View } from "./types";

// Per-player tendencies, tracked during a tournament. Bots read them through if/then rules
// ("the raiser folds to bets 70% of the time") and the test page shows them as results.

/** Stats a rule can read. Every one is a rate from 0 to 1. */
export const STAT_KEYS = ["vpip", "pfr", "aggression", "foldToBet"] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const STAT_LABELS: Record<StatKey, string> = {
  vpip: "plays hands (VPIP)",
  pfr: "raises preflop (PFR)",
  aggression: "bets or raises after the flop",
  foldToBet: "folds to a bet",
};

export interface StatLine extends Record<StatKey, number> {
  hands: number;
  showdowns: number;
  showdownWin: number; // share of showdowns won
}

/** Raw counts behind a StatLine. Add them up across games, then turn them into rates with lineOf(). */
export interface Counters {
  hands: number; vpip: number; pfr: number;
  bets: number; calls: number; folds: number; facedBet: number;
  showdowns: number; showdownWins: number;
}

export const blankCounters = (): Counters => ({ hands: 0, vpip: 0, pfr: 0, bets: 0, calls: 0, folds: 0, facedBet: 0, showdowns: 0, showdownWins: 0 });
const blank = blankCounters;
const rate = (a: number, b: number) => (b > 0 ? a / b : 0);

export function addCounters(into: Counters, from: Counters): void {
  for (const k of Object.keys(into) as (keyof Counters)[]) into[k] += from[k];
}

export function lineOf(c: Counters): StatLine {
  return {
    hands: c.hands,
    vpip: rate(c.vpip, c.hands),
    pfr: rate(c.pfr, c.hands),
    aggression: rate(c.bets, c.bets + c.calls + c.folds),
    foldToBet: rate(c.folds, c.facedBet),
    showdowns: c.showdowns,
    showdownWin: rate(c.showdownWins, c.showdowns),
  };
}

export class StatsBook {
  private c: Counters[];
  private vpipNow: boolean[];
  private pfrNow: boolean[];

  constructor(players: number) {
    this.c = Array.from({ length: players }, blank);
    this.vpipNow = new Array(players).fill(false);
    this.pfrNow = new Array(players).fill(false);
  }

  startHand(dealt: number[]): void {
    for (const s of dealt) this.c[s].hands++;
    this.vpipNow.fill(false);
    this.pfrNow.fill(false);
  }

  /** Call with the view the bot saw and the (legal) action it took. */
  record(v: View, a: Action): void {
    const s = v.seat;
    const c = this.c[s];
    if (v.street === "preflop") {
      if ((a.type === "call" || a.type === "raise") && !this.vpipNow[s]) { this.vpipNow[s] = true; c.vpip++; }
      if (a.type === "raise" && !this.pfrNow[s]) { this.pfrNow[s] = true; c.pfr++; }
      return;
    }
    if (a.type === "raise") c.bets++;
    else if (a.type === "call") c.calls++;
    else if (a.type === "fold") c.folds++;
    if (v.legal.toCall > 0) c.facedBet++;
  }

  endHand(events: HandEvent[]): void {
    const showed = new Set<number>();
    for (const e of events) {
      if (e.t === "show") { showed.add(e.p); this.c[e.p].showdowns++; }
      if (e.t === "win" && showed.has(e.p)) this.c[e.p].showdownWins++;
    }
  }

  line(seat: number): StatLine {
    return lineOf(this.c[seat]);
  }

  counters(seat: number): Counters {
    return { ...this.c[seat] };
  }
}
