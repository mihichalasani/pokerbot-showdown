// The 8 lessons and the builder settings each one unlocks. Shared by server and browser.
// Unlocking is a nudge, not security: the bot always plays with whatever the config says.

export type Feature = "seats" | "grid" | "callThreshold" | "aggression" | "bluff" | "betSize" | "shortStack" | "rules";

export const FEATURE_NAMES: Record<Feature, string> = {
  seats: "Seat tabs", grid: "Range grid painting", callThreshold: "Call threshold", aggression: "Aggression",
  bluff: "Bluff frequency", betSize: "Bet size", shortStack: "Short-stack mode", rules: "If/then rules",
};

export interface LessonMeta {
  n: number;
  title: string;
  minutes: number;
  unlocks: Feature[];
}

/** About 20 minutes in all, the event's lesson block. */
export const LESSONS: LessonMeta[] = [
  { n: 1, title: "How a hand works", minutes: 3, unlocks: [] },
  { n: 2, title: "Position: why acting last wins", minutes: 2, unlocks: ["seats"] },
  { n: 3, title: "Starting hands: reading the grid", minutes: 3, unlocks: ["grid"] },
  { n: 4, title: "Hand strength and pot odds", minutes: 3, unlocks: ["callThreshold"] },
  { n: 5, title: "Aggression and bluffing", minutes: 3, unlocks: ["aggression", "bluff"] },
  { n: 6, title: "Bet sizing", minutes: 2, unlocks: ["betSize"] },
  { n: 7, title: "Short stacks: all-in or fold", minutes: 2, unlocks: ["shortStack"] },
  { n: 8, title: "Reading stats", minutes: 3, unlocks: ["rules"] },
];

export const lessonFor = (f: Feature): number => LESSONS.find((l) => l.unlocks.includes(f))!.n;

/** What a team can edit, from the lessons it finished. The GM can unlock everything for teams who know poker. */
export function unlockedFeatures(done: number[], unlockAll: boolean): Set<Feature> {
  const all = LESSONS.flatMap((l) => l.unlocks);
  if (unlockAll) return new Set(all);
  return new Set(LESSONS.filter((l) => done.includes(l.n)).flatMap((l) => l.unlocks));
}
