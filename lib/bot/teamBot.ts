import type { Bot } from "../poker/types";
import { chartBot } from "./chartBot";
import { configBot } from "./configBot";
import { isChart, type TeamConfig } from "./teamConfig";

export { isChart, type TeamConfig };

export const teamBot = (config: TeamConfig): Bot => (isChart(config) ? chartBot(config) : configBot(config));
