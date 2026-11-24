import type { BotConfig } from "./config";
import { rangesFrom } from "./ranges";

// The four house bots teams test against. Each is an ordinary config, so they also work as
// starter templates in the builder. Range shares are [raise, call] of all 1326 combos.

export interface HouseBot {
  id: "tight" | "loose" | "maniac" | "station";
  name: string;
  blurb: string;
  color: string; // robot face color
  config: BotConfig;
}

export const HOUSE_BOTS: HouseBot[] = [
  {
    id: "tight", name: "Tight", color: "#234b89",
    blurb: "Plays few hands, and bets them hard.",
    config: {
      ranges: rangesFrom({ early: [0.08, 0.03], middle: [0.12, 0.04], late: [0.2, 0.06], blinds: [0.1, 0.1] }),
      aggression: { flop: 0.65, turn: 0.55, river: 0.45 },
      bluff: 0.05, betSize: 0.66, callThreshold: 0.55, shortStackBB: 10, rules: [],
    },
  },
  {
    id: "loose", name: "Loose", color: "#31c48d",
    blurb: "Plays lots of hands, but mostly calls.",
    config: {
      ranges: rangesFrom({ early: [0.15, 0.15], middle: [0.2, 0.2], late: [0.3, 0.25], blinds: [0.15, 0.35] }),
      aggression: { flop: 0.35, turn: 0.3, river: 0.25 },
      bluff: 0.1, betSize: 0.5, callThreshold: 0.35, shortStackBB: 8, rules: [],
    },
  },
  {
    id: "maniac", name: "Maniac", color: "#ff5a36",
    blurb: "Raises everything and bluffs constantly.",
    config: {
      ranges: rangesFrom({ early: [0.35, 0.1], middle: [0.45, 0.1], late: [0.6, 0.1], blinds: [0.4, 0.2] }),
      aggression: { flop: 0.85, turn: 0.8, river: 0.75 },
      bluff: 0.4, betSize: 1, callThreshold: 0.4, shortStackBB: 12, rules: [],
    },
  },
  {
    id: "station", name: "Calling station", color: "#ffc93c",
    blurb: "Calls almost anything, almost never raises.",
    config: {
      ranges: rangesFrom({ early: [0.03, 0.35], middle: [0.04, 0.45], late: [0.05, 0.55], blinds: [0.03, 0.6] }),
      aggression: { flop: 0.1, turn: 0.1, river: 0.1 },
      bluff: 0.02, betSize: 0.5, callThreshold: 0.2, shortStackBB: 0, rules: [],
    },
  },
];

export const houseBot = (id: HouseBot["id"]) => HOUSE_BOTS.find((b) => b.id === id)!;
