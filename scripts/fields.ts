// Test fields for the balance and structure scripts: extreme strategies plus sensible bots.
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { HOUSE_BOTS } from "../lib/bot/house";
import { rangesFrom, SEAT_GROUPS, topHands } from "../lib/bot/ranges";
import type { Contender } from "../lib/sim/series";

/** Raises every hand, bets the max, bluffs always. */
export const JAM: BotConfig = {
  ...STARTER_CONFIG,
  ranges: Object.fromEntries(SEAT_GROUPS.map((s) => [s, Object.fromEntries(topHands(1).map((h) => [h, "raise"]))])) as BotConfig["ranges"],
  aggression: { flop: 1, turn: 1, river: 1 }, bluff: 1, betSize: 1.5, callThreshold: 0, shortStackBB: 30,
};

/** Plays only the top 3% of hands. Survives by folding while others bust each other. */
export const NIT: BotConfig = {
  ...STARTER_CONFIG,
  ranges: rangesFrom({ early: [0.03, 0], middle: [0.03, 0], late: [0.03, 0], blinds: [0.03, 0] }),
  aggression: { flop: 1, turn: 1, river: 1 }, bluff: 0, callThreshold: 0.6,
};

/** A reasonable team config: starter, a bit tighter and bigger bets. */
export const SOLID: BotConfig = { ...STARTER_CONFIG, callThreshold: 0.55, bluff: 0.08, betSize: 0.75 };

const house = (i: number) => HOUSE_BOTS[i].config;
export const NIT_NAME = "Ultra nit";

export const FIELDS: Record<string, Contender[]> = {
  "with extremes": [
    { name: NIT_NAME, config: NIT }, { name: "Jam everything", config: JAM }, { name: "Starter", config: STARTER_CONFIG },
    { name: "Solid", config: SOLID }, ...HOUSE_BOTS.map((b) => ({ name: b.name, config: b.config })),
  ],
  "sensible + nit": [
    { name: NIT_NAME, config: NIT }, { name: "Starter", config: STARTER_CONFIG }, { name: "Solid", config: SOLID },
    { name: "Tight", config: house(0) }, { name: "Loose", config: house(1) },
    { name: "Starter b", config: { ...STARTER_CONFIG, bluff: 0.25 } }, { name: "Solid b", config: { ...SOLID, betSize: 1 } },
    { name: "Tight b", config: { ...house(0), callThreshold: 0.45 } },
  ],
};
