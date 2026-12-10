import type { CheckProps } from "@/components/learn/MultipleChoice";
import * as L1 from "./L1";
import * as L2 from "./L2";
import * as L3 from "./L3";
import * as L4 from "./L4";
import * as L5 from "./L5";
import * as L6 from "./L6";
import * as L7 from "./L7";
import * as L8 from "./L8";
import * as Chart from "./Chart";
import type { LessonId } from "@/lib/lessons";

// Lesson bodies and checks, by lesson. Titles, numbers and what each covers live in lib/lessons.ts.
// Keep lesson text in step with lib/bot/configBot.ts and content/settings.ts.

/** Lessons 4 and 7 word a few lines differently with v2 on, so bodies and checks are told which. */
export interface LessonProps { v2: boolean }

type LessonContent = { Body: (p: LessonProps) => React.ReactNode; Check: (p: CheckProps & LessonProps) => React.ReactNode };

export const LESSON_CONTENT: Record<LessonId, LessonContent> = {
  hand: L1, position: L2, startingHands: L3, potOdds: L4, aggression: L5, betSizing: L6, shortStacks: L7, stats: L8, chart: Chart,
};
