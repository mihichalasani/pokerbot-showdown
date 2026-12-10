"use client";

import type { ChartConfig } from "@/lib/bot/chartConfig";
import type { BotConfig } from "@/lib/bot/config";
import { isChart, type TeamConfig } from "@/lib/bot/teamConfig";
import { ChartEditor } from "./ChartEditor";
import { PostflopPanel } from "./PostflopPanel";
import { RulesEditor } from "./RulesEditor";
import { StartingHands } from "./StartingHands";

type Update = (fn: (config: TeamConfig) => TeamConfig) => void;

/** Shown when a saved v1 bot was fitted to v2 (Jerome's wording, Dec 10). */
export const CONVERTED_NOTE = "Your after-the-flop chart is the starter. Edit it to improve.";

/** The bot's settings: the starting-hands grid, then the chart (v2) or the sliders and rules (v1). */
export function BotSettings({ config, update, converted }: { config: TeamConfig; update: Update; converted: boolean }) {
  const startingHands = (
    <StartingHands ranges={config.ranges} onChange={(fn) => update((current) => ({ ...current, ranges: fn(current.ranges) }))} />
  );

  if (isChart(config)) {
    const updateChart = (fn: (chart: ChartConfig) => ChartConfig) => update((current) => (isChart(current) ? fn(current) : current));
    return (
      <div style={{ display: "grid", gap: 26 }}>
        <div style={{ maxWidth: 520, minWidth: 0 }}>{startingHands}</div>
        <ChartEditor config={config} update={updateChart} note={converted ? CONVERTED_NOTE : undefined} />
      </div>
    );
  }

  const updateSliders = (fn: (sliders: BotConfig) => BotConfig) => update((current) => (isChart(current) ? current : fn(current)));
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 26 }}>
        <div style={{ flex: "1 1 380px", minWidth: 0 }}>{startingHands}</div>
        <div style={{ flex: "1 1 280px", minWidth: 0 }}>
          <PostflopPanel config={config} update={updateSliders} />
        </div>
      </div>
      <RulesEditor rules={config.rules} onChange={(rules) => updateSliders((current) => ({ ...current, rules }))} />
    </>
  );
}
