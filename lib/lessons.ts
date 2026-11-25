// The 8 lessons. All optional: they're for people new to poker, and anyone can build a bot without them.
// Each setting's "?" panel links to the lesson that explains it (see content/settings.ts).

export interface LessonMeta {
  n: number;
  title: string;
  minutes: number;
  covers: string[]; // builder settings it explains, for the lesson list
}

/** About 20 minutes in all, the event's lesson block. */
export const LESSONS: LessonMeta[] = [
  { n: 1, title: "How a hand works", minutes: 3, covers: [] },
  { n: 2, title: "Position: why acting last wins", minutes: 2, covers: ["Seat tabs"] },
  { n: 3, title: "Starting hands: which ones to play", minutes: 3, covers: ["Starting hands"] },
  { n: 4, title: "Hand strength and pot odds", minutes: 3, covers: ["Call threshold"] },
  { n: 5, title: "Aggression and bluffing", minutes: 3, covers: ["Aggression", "Bluff frequency"] },
  { n: 6, title: "Bet sizing", minutes: 2, covers: ["Bet size"] },
  { n: 7, title: "Short stacks: all-in or fold", minutes: 2, covers: ["Short-stack mode"] },
  { n: 8, title: "Reading stats", minutes: 3, covers: ["If/then rules"] },
];
