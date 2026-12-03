import { ALL_HANDS, combos, TOTAL_COMBOS } from "./hands";
import { PREFLOP_EQUITY } from "./preflopEquity";
import type { Paint } from "./ranges";

// Starting hands grouped the way people talk about them. The builder sets Raise, Call or Fold per
// group; underneath, that still paints every hand in the group, so ConfigBot and saved configs are unchanged.

export type Choice = Paint | "fold";

export type GroupId =
  | "bigPairs" | "midPairs" | "smallPairs" | "bigAces" | "smallAcesSuited"
  | "smallAcesMixed" | "highCards" | "suitedConnectors" | "rest";

export interface HandGroup {
  id: GroupId;
  name: string;
  examples: string;
  cards: string; // an example, as "As Ah"
  hands: string[];
}

const both = (hs: string[]) => hs.flatMap((h) => [`${h}s`, `${h}o`]);

const LISTED: HandGroup[] = [
  { id: "bigPairs", name: "Big pairs", examples: "AA, KK, QQ, JJ, 10-10", cards: "As Ah", hands: ["AA", "KK", "QQ", "JJ", "TT"] },
  { id: "midPairs", name: "Medium pairs", examples: "99, 88, 77, 66", cards: "9s 9h", hands: ["99", "88", "77", "66"] },
  { id: "smallPairs", name: "Small pairs", examples: "55, 44, 33, 22", cards: "4s 4h", hands: ["55", "44", "33", "22"] },
  { id: "bigAces", name: "Ace with a big card", examples: "A-K, A-Q, A-J, A-10, any suits", cards: "As Kh", hands: both(["AK", "AQ", "AJ", "AT"]) },
  { id: "smallAcesSuited", name: "Ace with a small card, same suit", examples: "A-9 down to A-2, both one suit", cards: "Ah 5h", hands: ["A9s", "A8s", "A7s", "A6s", "A5s", "A4s", "A3s", "A2s"] },
  { id: "smallAcesMixed", name: "Ace with a small card, mixed suits", examples: "A-9 down to A-2, two suits", cards: "As 7h", hands: ["A9o", "A8o", "A7o", "A6o", "A5o", "A4o", "A3o", "A2o"] },
  { id: "highCards", name: "Two high cards", examples: "K-Q, K-J, K-10, Q-J, Q-10, J-10, any suits", cards: "Ks Qh", hands: both(["KQ", "KJ", "KT", "QJ", "QT", "JT"]) },
  { id: "suitedConnectors", name: "Suited connectors", examples: "10-9, 9-8, 8-7, 7-6, 6-5, 5-4, same suit", cards: "9h 8h", hands: ["T9s", "98s", "87s", "76s", "65s", "54s"] },
];

const listed = new Set(LISTED.flatMap((g) => g.hands));
const rest = ALL_HANDS.filter((h) => !listed.has(h));

/** A group's average equity against one random hand, weighted by how often each hand is dealt. */
export const groupStrength = (g: { hands: string[] }) =>
  g.hands.reduce((n, h) => n + combos(h) * PREFLOP_EQUITY[h], 0) / g.hands.reduce((n, h) => n + combos(h), 0);

/** Every one of the 169 starting hands is in exactly one group. Strongest first, "Everything else" last. */
export const HAND_GROUPS: HandGroup[] = [
  ...[...LISTED].sort((a, b) => groupStrength(b) - groupStrength(a)),
  { id: "rest", name: "Everything else", examples: `like 7-2, J-4, 9-3: ${rest.length} kinds of hands`, cards: "7s 2h", hands: rest },
];

const BY_HAND = new Map(HAND_GROUPS.flatMap((g) => g.hands.map((h) => [h, g] as const)));
export const groupOf = (hand: string): HandGroup => BY_HAND.get(hand)!;
export const groupById = (id: GroupId): HandGroup => HAND_GROUPS.find((g) => g.id === id)!;

/** A seat's range from one choice per group (groups left out fold). */
export function rangeFromGroups(choices: Partial<Record<GroupId, Choice>>): Record<string, Paint> {
  const range: Record<string, Paint> = {};
  for (const g of HAND_GROUPS) {
    const c = choices[g.id];
    if (c && c !== "fold") for (const h of g.hands) range[h] = c;
  }
  return range;
}

/** What a group is set to in a range, or "mixed" if its hands disagree (an older save, or a house bot). */
export function groupState(range: Record<string, Paint>, g: HandGroup): Choice | "mixed" {
  const first = range[g.hands[0]] ?? "fold";
  return g.hands.every((h) => (range[h] ?? "fold") === first) ? first : "mixed";
}

export function setGroup(range: Record<string, Paint>, g: HandGroup, choice: Choice): Record<string, Paint> {
  const next = { ...range };
  for (const h of g.hands) {
    if (choice === "fold") delete next[h];
    else next[h] = choice;
  }
  return next;
}

/** Share of all 1,326 two-card combos a group stands for. */
export const groupShare = (g: HandGroup) => g.hands.reduce((n, h) => n + combos(h), 0) / TOTAL_COMBOS;

/** A share of hands in plain words: "1 in 14 hands", "7 in 10 hands". */
export const handsText = (share: number) => (share >= 0.5 ? `${Math.round(share * 10)} in 10 hands` : `1 in ${Math.round(1 / share)} hands`);

/** How often a group is dealt, in plain words. */
export const dealtText = (g: HandGroup) => handsText(groupShare(g));
