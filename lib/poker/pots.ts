import type { Action, Legal } from "./types";

/**
 * Split everything that was put in into the main pot and side pots, and award each one.
 * Pots are built level by level from each player's total contribution, so an uncalled
 * bet (chips nobody else matched) comes back to its owner as a pot only they can win.
 *
 * @param values hand value per seat, only read for seats that didn't fold
 * @param oddChipOrder seats starting left of the button; leftover chips from a split go in this order
 * @returns chips won per seat
 */
export function settle(total: number[], folded: boolean[], values: number[], oddChipOrder: number[]): number[] {
  const awards = total.map(() => 0);
  const split = (amount: number, winners: number[]) => {
    const share = Math.floor(amount / winners.length);
    let rest = amount - share * winners.length;
    for (const w of winners) awards[w] += share;
    for (const s of oddChipOrder) {
      if (rest === 0) break;
      if (winners.includes(s)) { awards[s]++; rest--; }
    }
  };

  const levels = [...new Set(total.filter((t) => t > 0))].sort((a, b) => a - b);
  let prev = 0;
  let carry = 0;
  let lastWinners: number[] = [];
  for (const level of levels) {
    let amount = carry;
    carry = 0;
    for (const t of total) amount += Math.min(t, level) - Math.min(t, prev);
    prev = level;
    const eligible = total.flatMap((t, s) => (!folded[s] && t >= level ? [s] : []));
    if (eligible.length === 0) {
      // Only folded players reached this level. Their chips join the pot below.
      if (lastWinners.length) split(amount, lastWinners);
      else carry = amount;
      continue;
    }
    const best = Math.max(...eligible.map((s) => values[s]));
    lastWinners = eligible.filter((s) => values[s] === best);
    split(amount, lastWinners);
  }
  return awards;
}

/** Turn whatever a bot asked for into a legal action. Bots never crash a game. */
export function normalize(a: Action, legal: Legal): Action {
  switch (a.type) {
    case "fold":
      return legal.canCheck ? { type: "check" } : a; // never fold when checking is free
    case "check":
      return legal.canCheck ? a : { type: "fold" };
    case "call":
      return legal.canCheck ? { type: "check" } : a;
    case "raise": {
      if (!legal.canRaise) return legal.canCheck ? { type: "check" } : { type: "call" };
      const to = Math.round(Number.isFinite(a.to) ? a.to : legal.maxRaiseTo);
      return { type: "raise", to: Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, to)) };
    }
  }
}
