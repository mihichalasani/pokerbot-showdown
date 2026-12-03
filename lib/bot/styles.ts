import type { SeatGroup } from "../poker/types";
import { type Choice, type GroupId, rangeFromGroups } from "./groups";
import { playShare, type Ranges, SEAT_GROUPS } from "./ranges";

// The builder's first question: how picky is your bot before the flop? Each style sets all four
// seats at once, stricter early and looser late, so a beginner makes one choice instead of 36.

export type StyleId = "picky" | "balanced" | "loose";

export interface BotStyle {
  id: StyleId;
  name: string;
  blurb: string;
  seats: Record<SeatGroup, Partial<Record<GroupId, Choice>>>;
}

export const BOT_STYLES: BotStyle[] = [
  {
    id: "picky", name: "Picky", blurb: "Only great hands. Loses little, wins small pots.",
    seats: {
      early: { bigPairs: "raise", bigAces: "raise" },
      middle: { bigPairs: "raise", midPairs: "raise", bigAces: "raise" },
      late: { bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise", smallPairs: "call" },
      blinds: { bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call" },
    },
  },
  {
    id: "balanced", name: "Balanced", blurb: "Strong hands early, more hands from late seats.",
    seats: {
      early: { bigPairs: "raise", bigAces: "raise", midPairs: "call" },
      middle: { bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call", highCards: "call" },
      late: {
        bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise",
        smallPairs: "call", smallAcesSuited: "call", suitedConnectors: "call",
      },
      blinds: { bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call", highCards: "call", smallAcesSuited: "call" },
    },
  },
  {
    id: "loose", name: "Loose", blurb: "Plays lots of hands. Bigger pots, bigger swings.",
    seats: {
      early: { bigPairs: "raise", midPairs: "raise", bigAces: "raise", smallPairs: "call", highCards: "call", smallAcesSuited: "call" },
      middle: {
        bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise",
        smallPairs: "call", smallAcesSuited: "call", suitedConnectors: "call",
      },
      late: {
        bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise", smallAcesSuited: "raise",
        smallPairs: "call", smallAcesMixed: "call", suitedConnectors: "call",
      },
      blinds: {
        bigPairs: "raise", midPairs: "raise", bigAces: "raise", highCards: "raise",
        smallPairs: "call", smallAcesSuited: "call", smallAcesMixed: "call", suitedConnectors: "call",
      },
    },
  },
];

export const styleById = (id: StyleId): BotStyle => BOT_STYLES.find((s) => s.id === id)!;

export function styleRanges(style: BotStyle): Ranges {
  return Object.fromEntries(SEAT_GROUPS.map((seat) => [seat, rangeFromGroups(style.seats[seat])])) as Ranges;
}

const sameRange = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([h, p]) => b[h] === p);

/** Which style these ranges are exactly, or null once a team has changed a seat by hand. */
export function styleOf(ranges: Ranges): StyleId | null {
  return BOT_STYLES.find((s) => { const r = styleRanges(s); return SEAT_GROUPS.every((seat) => sameRange(ranges[seat], r[seat])); })?.id ?? null;
}

/** Share of hands the bot plays, averaged over the four seats: a rough "how often it plays". */
export const averageShare = (ranges: Ranges) => SEAT_GROUPS.reduce((n, seat) => n + playShare(ranges[seat]), 0) / SEAT_GROUPS.length;

/** Below or above these shares, the builder's meter and the coach notes both warn. Every style sits between. */
export const TOO_FEW_HANDS = 0.1;
export const TOO_MANY_HANDS = 0.45;
