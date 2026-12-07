import type { TestResult } from "@/lib/sim/testRun";

// What the practice headline shows, in whole percents. The luck range is rounded outward (low end
// down, high end up), so the range on screen always contains the real one. The verdict compares the
// same whole percents the team sees, so the words never disagree with the numbers.

export type Verdict = "above" | "below" | "close";

export interface WinRateSummary {
  winRate: number;
  lowest: number;
  highest: number;
  average: number;
  verdict: Verdict;
}

const toPercent = (fraction: number) => fraction * 100;

export function summarizeWinRate(result: Pick<TestResult, "winRate" | "winRate95" | "players">): WinRateSummary {
  const winRate = Math.round(toPercent(result.winRate));
  const lowest = Math.floor(toPercent(result.winRate95.lower));
  const highest = Math.ceil(toPercent(result.winRate95.upper));
  const average = Math.round(toPercent(1 / result.players));
  const verdict: Verdict = lowest > average ? "above" : highest < average ? "below" : "close";
  return { winRate, lowest, highest, average, verdict };
}
