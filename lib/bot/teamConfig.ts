import type { ChartConfig } from "./chartConfig";
import { parseChartConfig } from "./chartParse";
import { STARTER_CHART } from "./chartStarter";
import { type BotConfig, isObj, parseConfig, STARTER_CONFIG } from "./config";

/** What a team saves: v1 sliders, or a v2 strategy chart. House bots stay v1 configs. */
export type TeamConfig = BotConfig | ChartConfig;

export const isChart = (config: TeamConfig): config is ChartConfig => "kind" in config && config.kind === "chart";

/** The bot a team starts from, and plays with if it never saves. */
export const starterFor = (v2: boolean): TeamConfig => (v2 ? STARTER_CHART : STARTER_CONFIG);

/**
 * A saved bot of the other kind than the switch asks for, such as a v1 bot saved before v2 was
 * switched on, keeps the team's starting-hands grid and takes the starter for everything else
 * (Jerome, Dec 10). `converted` lets the builder tell the team.
 */
export function fitToSwitch(config: TeamConfig, v2: boolean): { config: TeamConfig; converted: boolean } {
  if (isChart(config) === v2) return { config, converted: false };
  return { config: { ...starterFor(v2), ranges: config.ranges }, converted: true };
}

/**
 * Check a save from the browser. With v2 off this is exactly the v1 check, so nothing changes for
 * v1. With v2 on, a config tagged as a chart is checked as a chart.
 */
export function parseTeamConfig(input: unknown, v2: boolean): { config: TeamConfig; errors: string[] } {
  if (v2 && isObj(input) && input.kind === "chart") return parseChartConfig(input);
  return parseConfig(input);
}
