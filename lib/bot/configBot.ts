import { normalize } from "../poker/pots";
import { handStrength } from "../poker/strength";
import type { Action, Bot, BotContext, Decision, View } from "../poker/types";
import type { BotConfig } from "./config";
import { handLabel } from "./hands";
import type { Ranges } from "./ranges";
import { applyRules, type Settings } from "./rules";

// The one bot every team runs. Its behavior is entirely the team's config, and every
// decision comes with a reason in plain words for replays and the projector.

/** Open-raise to this many big blinds, plus one per limper. */
export const OPEN_BB = 2.5;
/** Re-raise to this many times the raise, plus one raise-size per caller. */
export const RERAISE_X = 3;
/** Hand strength at which a hand facing a bet is strong enough to raise (at the aggression rate). */
export const STRONG_HAND = 0.8;
/** A bet this close to the whole stack just goes all-in instead of leaving crumbs behind. */
const ALL_IN_SHARE = 0.8;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const FOLD: Action = { type: "fold" };
const CHECK: Action = { type: "check" };
const CALL: Action = { type: "call" };
const raise = (to: number): Action => ({ type: "raise", to });

/** Make the action legal, then say what happened and why: "Called: hand strength 44% beat ...". */
export function decide(v: View, want: Action, because: string): Decision {
  let w = want;
  if (w.type === "raise" && v.legal.canRaise && w.to >= v.legal.maxRaiseTo * ALL_IN_SHARE) w = raise(v.legal.maxRaiseTo);
  const a = normalize(w, v.legal);
  const verb =
    a.type === "fold" ? "Folded" : a.type === "check" ? "Checked" : a.type === "call" ? "Called"
    : a.to === v.legal.maxRaiseTo ? "All-in" : v.currentBet === 0 ? `Bet ${a.to}` : `Raised to ${a.to}`;
  const blocked = want.type === "raise" && a.type !== "raise" ? " (raising wasn't allowed here)" : "";
  return { action: a, reason: { text: `${verb}: ${because}${blocked}` } };
}

/** When the bot only goes all-in or folds. v1 sliders: under the limit. v2 charts: at or under it. */
export interface ShortStackRule {
  limitBB: number; // 0 is off
  includesLimit: boolean;
}

export function preflop(ranges: Ranges, shortStack: ShortStackRule, v: View): Decision {
  const label = handLabel(v.hole);
  const paint = ranges[v.position]?.[label];
  const where = v.position === "blinds" ? "in the blinds" : `from the ${v.position} seat`;
  const inRange = paint ? `${label} is a ${paint === "raise" ? "Raise" : "Call"} hand ${where}` : `${label} isn't in its range ${where}`;

  const bigBlinds = (v.stack + v.streetBet) / v.bb;
  const { limitBB, includesLimit } = shortStack;
  if (limitBB > 0 && (includesLimit ? bigBlinds <= limitBB : bigBlinds < limitBB)) {
    const short = `short stack (${bigBlinds.toFixed(1)} BB, ${includesLimit ? "at or under" : "under"} ${limitBB}) and ${inRange}`;
    return decide(v, paint ? raise(v.legal.maxRaiseTo || Infinity) : FOLD, short);
  }
  if (v.raises === 0) {
    if (paint === "raise") return decide(v, raise((OPEN_BB + v.callers) * v.bb), `${inRange}, so it opens`);
    return decide(v, paint === "call" ? CALL : FOLD, inRange);
  }
  if (paint === "raise" && v.raises === 1) {
    return decide(v, raise(v.currentBet * (RERAISE_X + v.callers)), `${inRange}, so it re-raises`);
  }
  if (paint === "raise") return decide(v, CALL, `${inRange}. Raise hands call a re-raise`);
  if (paint === "call" && v.raises === 1) return decide(v, CALL, inRange);
  return decide(v, FOLD, paint ? `${inRange}, but Call hands fold to a re-raise` : inRange);
}

function postflop(s: Settings, v: View, strength: number, roll: number): Decision {
  const street = v.street as "flop" | "turn" | "river";
  const agg = s.aggression[street];
  const str = `hand strength ${pct(strength)}`;
  const thr = `call threshold (${pct(s.callThreshold)})`;

  if (v.legal.canCheck) {
    const bet = raise(Math.max(v.bb, s.betSize * v.pot));
    if (strength >= s.callThreshold) {
      return roll < agg
        ? decide(v, bet, `${str} is above its ${thr} and the ${pct(agg)} ${street} aggression roll hit`)
        : decide(v, CHECK, `${str} is above its ${thr}, but the ${pct(agg)} aggression roll missed`);
    }
    return roll < s.bluff
      ? decide(v, bet, `bluff! ${str} is below its ${thr}, but the ${pct(s.bluff)} bluff roll hit`)
      : decide(v, CHECK, `${str} is below its ${thr}`);
  }

  const potOdds = v.legal.toCall / (v.pot + v.legal.toCall);
  const reraise = raise(v.currentBet + s.betSize * (v.pot + v.legal.toCall));
  if (strength >= s.callThreshold && strength >= potOdds) {
    if (strength >= STRONG_HAND && roll < agg) {
      return decide(v, reraise, `${str} is strong (${pct(STRONG_HAND)}+) and the ${pct(agg)} aggression roll hit`);
    }
    return decide(v, CALL, `${str} beat its ${thr} and the ${pct(potOdds)} the pot odds needed`);
  }
  if (roll < s.bluff) return decide(v, reraise, `bluff! ${str} is weak, but the ${pct(s.bluff)} bluff roll hit`);
  const miss = strength < s.callThreshold ? `below its ${thr}` : `below the ${pct(potOdds)} the pot odds needed`;
  return decide(v, FOLD, `${str} is ${miss}`);
}

export function configBot(cfg: BotConfig): Bot {
  // Hand strength costs a few hundred evaluations, so work it out once per seat per street.
  const cache = new Map<number, { key: string; value: number }>();
  const strengthOf = (v: View, ctx: BotContext) => {
    const key = `${ctx.handNo}:${v.street}`;
    const hit = cache.get(v.seat);
    if (hit?.key === key) return hit.value;
    const value = handStrength(v.hole, v.board, ctx.rng);
    cache.set(v.seat, { key, value });
    return value;
  };

  return (v, ctx) => {
    const { s, fired } = applyRules(cfg, v, ctx.stats);
    const d = v.street === "preflop"
      ? preflop(cfg.ranges, { limitBB: s.shortStackBB, includesLimit: false }, v)
      : postflop(s, v, strengthOf(v, ctx), ctx.rng.next());
    if (fired.length && d.reason) d.reason.text = `${fired.join(". ")}. ${d.reason.text}`;
    return d;
  };
}
