// The lessons. All optional: they're for people new to poker, and anyone can build a bot without them.
// Each setting's "?" panel links to the lesson that explains it (see content/settings.ts).
// With v2 on (Jerome, Dec 10), "Your strategy chart" replaces lessons 5, 6 and 8, and the
// short-stack lesson moves up to 6.

export type LessonId =
  | "hand" | "position" | "startingHands" | "potOdds" | "aggression" | "betSizing" | "shortStacks" | "stats" | "chart";

export interface LessonMeta {
  n: number;
  id: LessonId;
  title: string;
  minutes: number;
  covers: string[]; // builder settings it explains, for the lesson list
}

const HAND = { id: "hand", title: "How a hand works", minutes: 3, covers: [] } as const;
const POSITION = { id: "position", title: "Position: why acting last wins", minutes: 2, covers: ["Seat tabs"] } as const;
const STARTING_HANDS = { id: "startingHands", title: "Starting hands: which ones to play", minutes: 3, covers: ["Starting hands"] } as const;
const SHORT_STACKS = { id: "shortStacks", title: "Short stacks: all-in or fold", minutes: 2 } as const;

const numbered = (lessons: Omit<LessonMeta, "n">[]): LessonMeta[] => lessons.map((lesson, index) => ({ ...lesson, n: index + 1 }));

/** About 20 minutes in all, the event's lesson block. */
export const LESSONS_V1: LessonMeta[] = numbered([
  { ...HAND, covers: [] },
  { ...POSITION, covers: [...POSITION.covers] },
  { ...STARTING_HANDS, covers: [...STARTING_HANDS.covers] },
  { id: "potOdds", title: "Hand strength and pot odds", minutes: 3, covers: ["Call threshold"] },
  { id: "aggression", title: "Aggression and bluffing", minutes: 3, covers: ["Aggression", "Bluff frequency"] },
  { id: "betSizing", title: "Bet sizing", minutes: 2, covers: ["Bet size"] },
  { ...SHORT_STACKS, covers: ["Short-stack mode"] },
  { id: "stats", title: "Reading stats", minutes: 3, covers: ["If/then rules"] },
]);

export const LESSONS_V2: LessonMeta[] = numbered([
  { ...HAND, covers: [] },
  { ...POSITION, covers: [...POSITION.covers] },
  { ...STARTING_HANDS, covers: [...STARTING_HANDS.covers] },
  { id: "potOdds", title: "Hand strength and pot odds", minutes: 3, covers: [] },
  { id: "chart", title: "Your strategy chart", minutes: 5, covers: ["After the flop"] },
  { ...SHORT_STACKS, covers: ["Short stack"] },
]);

export const lessonsFor = (v2: boolean): LessonMeta[] => (v2 ? LESSONS_V2 : LESSONS_V1);
