import { STAT_KEYS, type StatKey } from "../poker/stats";
import type { SeatGroup } from "../poker/types";
import { rangeFromGroups } from "./groups";
import { HAND_SET } from "./hands";
import { type Paint, type Ranges, SEAT_GROUPS } from "./ranges";

/** What a team builds. Every team's bot is ConfigBot reading one of these. */
export interface BotConfig {
  ranges: Ranges;
  aggression: { flop: number; turn: number; river: number }; // 0-1: how often good hands bet
  bluff: number;          // 0-1: how often weak hands bet anyway
  betSize: number;        // 0.25-1.5, as a share of the pot
  callThreshold: number;  // 0-1: the hand strength needed to keep going
  shortStackBB: number;   // 0-30: below this many big blinds, all-in or fold. 0 is off
  rules: Rule[];
}

export type RuleSetting = "aggression" | "bluff" | "betSize" | "callThreshold";

/** "If the raiser folds to bets more than 60% of the time, add 20% to my bluff frequency." */
export interface Rule {
  if: { who: "raiser" | "table"; stat: StatKey; op: ">" | "<"; value: number };
  then: { setting: RuleSetting; op: "+" | "-" | "="; value: number };
}

export const MAX_RULES = 5;
export const LIMITS = {
  aggression: [0, 1], bluff: [0, 1], betSize: [0.25, 1.5], callThreshold: [0, 1], shortStackBB: [0, 30],
} as const;

/**
 * The starting point every team gets. Deliberately decent, not good. Its hands are set by group,
 * so the builder's hand groups all show one clear choice (none "mixed").
 */
export const STARTER_CONFIG: BotConfig = {
  ranges: {
    early: rangeFromGroups({ bigPairs: "raise", bigAces: "raise", midPairs: "call" }),
    middle: rangeFromGroups({ bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call", highCards: "call" }),
    late: rangeFromGroups({
      bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise",
      smallPairs: "call", smallAcesSuited: "call", suitedConnectors: "call",
    }),
    blinds: rangeFromGroups({ bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call", highCards: "call", smallAcesSuited: "call" }),
  },
  aggression: { flop: 0.6, turn: 0.5, river: 0.4 },
  bluff: 0.15,
  betSize: 0.66,
  callThreshold: 0.35,
  shortStackBB: 12,
  rules: [],
};

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Check and clean a config from the browser. Bad values fall back to the starter's and are listed in `errors`. */
export function parseConfig(input: unknown): { config: BotConfig; errors: string[] } {
  const errors: string[] = [];
  const src = isObj(input) ? input : (errors.push("config must be an object"), {});
  const num = (x: unknown, key: keyof typeof LIMITS, fallback: number, name: string = key): number => {
    if (typeof x !== "number" || !Number.isFinite(x)) { errors.push(`${name} must be a number`); return fallback; }
    const [lo, hi] = LIMITS[key];
    return Math.min(hi, Math.max(lo, x));
  };

  const ranges = {} as Ranges;
  const srcRanges = isObj(src.ranges) ? src.ranges : (errors.push("ranges missing"), {});
  for (const seat of SEAT_GROUPS) {
    ranges[seat] = {};
    const r = srcRanges[seat];
    if (!isObj(r)) { errors.push(`ranges.${seat} missing`); continue; }
    for (const [hand, paint] of Object.entries(r)) {
      if (HAND_SET.has(hand) && (paint === "raise" || paint === "call")) ranges[seat as SeatGroup][hand] = paint as Paint;
      else errors.push(`ranges.${seat}.${hand} is not a valid hand and paint`);
    }
  }

  const s = STARTER_CONFIG;
  const agg = isObj(src.aggression) ? src.aggression : (errors.push("aggression missing"), {});
  const rules = Array.isArray(src.rules) ? src.rules.slice(0, MAX_RULES).flatMap((r, i) => {
    const rule = parseRule(r);
    if (!rule) errors.push(`rule ${i + 1} is not valid`);
    return rule ? [rule] : [];
  }) : [];
  if (Array.isArray(src.rules) && src.rules.length > MAX_RULES) errors.push(`at most ${MAX_RULES} rules`);

  return {
    config: {
      ranges,
      aggression: {
        flop: num(agg.flop, "aggression", s.aggression.flop, "aggression.flop"),
        turn: num(agg.turn, "aggression", s.aggression.turn, "aggression.turn"),
        river: num(agg.river, "aggression", s.aggression.river, "aggression.river"),
      },
      bluff: num(src.bluff, "bluff", s.bluff),
      betSize: num(src.betSize, "betSize", s.betSize),
      callThreshold: num(src.callThreshold, "callThreshold", s.callThreshold),
      shortStackBB: Math.round(num(src.shortStackBB, "shortStackBB", s.shortStackBB)),
      rules,
    },
    errors,
  };
}

function parseRule(r: unknown): Rule | null {
  if (!isObj(r) || !isObj(r.if) || !isObj(r.then)) return null;
  const c = r.if, t = r.then;
  const ok =
    (c.who === "raiser" || c.who === "table") && STAT_KEYS.includes(c.stat as StatKey) &&
    (c.op === ">" || c.op === "<") && typeof c.value === "number" && c.value >= 0 && c.value <= 1 &&
    ["aggression", "bluff", "betSize", "callThreshold"].includes(t.setting as string) &&
    (t.op === "+" || t.op === "-" || t.op === "=") && typeof t.value === "number" && Number.isFinite(t.value) &&
    Math.abs(t.value) <= 1.5;
  return ok ? (r as unknown as Rule) : null;
}
