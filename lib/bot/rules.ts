import { STAT_LABELS, type StatsBook } from "../poker/stats";
import type { View } from "../poker/types";
import { type BotConfig, LIMITS, type Rule, type RuleSetting } from "./config";

/** The settings a decision actually uses, after if/then rules have adjusted them. */
export type Settings = Pick<BotConfig, "aggression" | "bluff" | "betSize" | "callThreshold" | "shortStackBB">;

/** Stats are noise until a player has played this many hands. Rules wait until then. */
export const MIN_HANDS_FOR_RULES = 10;

const SETTING_NAMES: Record<RuleSetting, string> = {
  aggression: "aggression", bluff: "bluff frequency", betSize: "bet size", callThreshold: "call threshold",
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
const clamp = (x: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, x));

/** Apply every rule whose condition holds right now. Returns the adjusted settings and a line per rule that fired. */
export function applyRules(cfg: BotConfig, v: View, stats: StatsBook): { s: Settings; fired: string[] } {
  const s: Settings = {
    aggression: { ...cfg.aggression }, bluff: cfg.bluff, betSize: cfg.betSize,
    callThreshold: cfg.callThreshold, shortStackBB: cfg.shortStackBB,
  };
  const fired: string[] = [];
  for (const rule of cfg.rules) {
    const value = observed(rule, v, stats);
    if (value === null) continue;
    const hit = rule.if.op === ">" ? value > rule.if.value : value < rule.if.value;
    if (!hit) continue;
    adjust(s, rule);
    const who = rule.if.who === "raiser" ? "The raiser" : "The table";
    const change = rule.then.op === "=" ? `set to ${pct(rule.then.value)}` : `${rule.then.op}${pct(rule.then.value)}`;
    fired.push(`Rule: ${who} ${STAT_LABELS[rule.if.stat]} ${pct(value)} (${rule.if.op} ${pct(rule.if.value)}), so ${SETTING_NAMES[rule.then.setting]} ${change}`);
  }
  return { s, fired };
}

function observed(rule: Rule, v: View, stats: StatsBook): number | null {
  if (rule.if.who === "raiser") {
    if (v.aggressor < 0 || v.aggressor === v.seat) return null;
    const line = stats.line(v.aggressor);
    return line.hands >= MIN_HANDS_FOR_RULES ? line[rule.if.stat] : null;
  }
  const lines = v.opponents.map((o) => stats.line(o)).filter((l) => l.hands >= MIN_HANDS_FOR_RULES);
  if (!lines.length) return null;
  return lines.reduce((a, l) => a + l[rule.if.stat], 0) / lines.length;
}

function adjust(s: Settings, rule: Rule): void {
  const { setting, op, value } = rule.then;
  const apply = (x: number) => (op === "=" ? value : op === "+" ? x + value : x - value);
  if (setting === "aggression") {
    for (const street of ["flop", "turn", "river"] as const) s.aggression[street] = clamp(apply(s.aggression[street]), LIMITS.aggression);
  } else {
    s[setting] = clamp(apply(s[setting]), LIMITS[setting]);
  }
}
