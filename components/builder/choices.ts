import type { Choice } from "@/lib/bot/groups";
import type { SeatGroup } from "@/lib/poker/types";

// Raise, Call and Fold look the same everywhere in the starting hands panel.

// `text` is the label colour on `color`: dark on the bright raise and call, the page text on fold.
export const CHOICES: { value: Choice; label: string; color: string; text: string; tint: string; means: string }[] = [
  { value: "raise", label: "Raise", color: "var(--tomato)", text: "var(--ink)", tint: "var(--tint-bad)", means: "bet to take charge" },
  { value: "call", label: "Call", color: "var(--sun)", text: "var(--ink)", tint: "var(--tint-note)", means: "pay a little to see the flop" },
  { value: "fold", label: "Fold", color: "var(--fold)", text: "var(--text)", tint: "var(--paper)", means: "skip the hand" },
];
export const choiceOf = (c: Choice) => CHOICES.find((x) => x.value === c)!;

export const SEAT_NAMES: Record<SeatGroup, string> = { early: "Early", middle: "Middle", late: "Late", blinds: "Blinds" };

export const SEAT_ABOUT: Record<SeatGroup, string> = {
  early: "You act first, with lots of players still to come. One of them may have a great hand, so stick to strong ones.",
  middle: "A few players still act after you.",
  late: "You act last or nearly last, after seeing what everyone else did. You can play more hands here.",
  blinds: "You already paid a forced bet, so joining in costs less. But after the flop you act first.",
};

export const pct = (x: number) => `${Math.round(x * 100)}%`;
