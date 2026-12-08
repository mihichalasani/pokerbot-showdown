import { STAT_KEYS, type StatKey } from "../poker/stats";
import type { SeatGroup } from "../poker/types";
import { HAND_SET } from "./hands";
import { type Paint, type Ranges, SEAT_GROUPS } from "./ranges";
import { styleById, styleRanges } from "./styles";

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

const RULE_SETTINGS = ["aggression", "bluff", "betSize", "callThreshold"] as const;
export type RuleSetting = (typeof RULE_SETTINGS)[number];

/** "If the raiser folds to bets more than 60% of the time, add 20% to my bluff frequency." */
export interface Rule {
  if: { who: "raiser" | "table"; stat: StatKey; op: ">" | "<"; value: number };
  then: { setting: RuleSetting; op: "+" | "-" | "="; value: number };
}

export const MAX_RULES = 5;
export const LIMITS = {
  aggression: [0, 1], bluff: [0, 1], betSize: [0.25, 1.5], callThreshold: [0, 1], shortStackBB: [0, 30],
} as const;

/** The starting point every team gets. Deliberately decent, not good. Its hands are the Balanced style. */
export const STARTER_CONFIG: BotConfig = {
  ranges: styleRanges(styleById("balanced")),
  aggression: { flop: 0.6, turn: 0.5, river: 0.4 },
  bluff: 0.15,
  betSize: 0.66,
  callThreshold: 0.35,
  shortStackBB: 12,
  rules: [],
};

export const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Keep only real hands painted Raise or Call. Anything else is listed in `errors`. */
export function parseRanges(input: unknown, errors: string[]): Ranges {
  const ranges = {} as Ranges;
  const srcRanges = isObj(input) ? input : (errors.push("ranges missing"), {});
  for (const seat of SEAT_GROUPS) {
    ranges[seat] = {};
    const r = srcRanges[seat];
    if (!isObj(r)) { errors.push(`ranges.${seat} missing`); continue; }
    for (const [hand, paint] of Object.entries(r)) {
      if (HAND_SET.has(hand) && (paint === "raise" || paint === "call")) ranges[seat as SeatGroup][hand] = paint as Paint;
      else errors.push(`ranges.${seat}.${hand} is not a valid hand and paint`);
    }
  }
  return ranges;
}

/** Check and clean a config from the browser. Bad values fall back to the starter's and are listed in `errors`. */
export function parseConfig(input: unknown): { config: BotConfig; errors: string[] } {
  const errors: string[] = [];
  const src = isObj(input) ? input : (errors.push("config must be an object"), {});
  const num = (x: unknown, key: keyof typeof LIMITS, fallback: number, name: string = key): number => {
    if (typeof x !== "number" || !Number.isFinite(x)) { errors.push(`${name} must be a number`); return fallback; }
    const [lo, hi] = LIMITS[key];
    return Math.min(hi, Math.max(lo, x));
  };

  const ranges = parseRanges(src.ranges, errors);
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

function parseRule(input: unknown): Rule | null {
  if (!isObj(input) || !isObj(input.if) || !isObj(input.then)) return null;
  const { who, stat, op: comparison, value: threshold } = input.if;
  const { setting, op: adjustment, value: amount } = input.then;
  const knownStat = STAT_KEYS.find((key) => key === stat);
  const knownSetting = RULE_SETTINGS.find((key) => key === setting);

  if (who !== "raiser" && who !== "table") return null;
  if (!knownStat || (comparison !== ">" && comparison !== "<")) return null;
  if (typeof threshold !== "number" || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) return null;
  if (!knownSetting || (adjustment !== "+" && adjustment !== "-" && adjustment !== "=")) return null;
  if (typeof amount !== "number" || !Number.isFinite(amount) || Math.abs(amount) > 1.5) return null;

  return {
    if: { who, stat: knownStat, op: comparison, value: threshold },
    then: { setting: knownSetting, op: adjustment, value: amount },
  };
}
