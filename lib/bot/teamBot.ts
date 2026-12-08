import type { Bot } from "../poker/types";
import { chartBot } from "./chartBot";
import type { ChartConfig } from "./chartConfig";
import type { BotConfig } from "./config";
import { configBot } from "./configBot";

/** What a team saves: v1 sliders, or a v2 strategy chart. House bots stay v1 configs. */
export type TeamConfig = BotConfig | ChartConfig;

export const isChart = (config: TeamConfig): config is ChartConfig => "kind" in config && config.kind === "chart";

export const teamBot = (config: TeamConfig): Bot => (isChart(config) ? chartBot(config) : configBot(config));
