import type { CheckProps } from "@/components/learn/MultipleChoice";
import * as L1 from "./L1";
import * as L2 from "./L2";
import * as L3 from "./L3";
import * as L4 from "./L4";
import * as L5 from "./L5";
import * as L6 from "./L6";
import * as L7 from "./L7";
import * as L8 from "./L8";

// Lesson bodies and checks, by lesson number. Titles and what each covers live in lib/lessons.ts.
// Keep lesson text in step with lib/bot/configBot.ts and content/settings.ts.

export const LESSON_CONTENT: Record<number, { Body: () => React.ReactNode; Check: (p: CheckProps) => React.ReactNode }> = {
  1: L1, 2: L2, 3: L3, 4: L4, 5: L5, 6: L6, 7: L7, 8: L8,
};
