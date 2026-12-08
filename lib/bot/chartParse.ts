import {
  actionsFor, type ChartConfig, type PostflopAction, type PostflopChart, POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS,
  SHORT_STACK_CHOICES, type ShortStackBB,
} from "./chartConfig";
import { isObj, parseRanges } from "./config";
import { STARTER_CHART } from "./chartStarter";

/** Check and clean a chart from the browser. Bad squares fall back to the starter's and are listed in `errors`. */
export function parseChartConfig(input: unknown): { config: ChartConfig; errors: string[] } {
  const errors: string[] = [];
  const source = isObj(input) ? input : (errors.push("chart must be an object"), {});
  if (source.kind !== "chart") errors.push('kind must be "chart"');

  const postflopSource = isObj(source.postflop) ? source.postflop : (errors.push("postflop chart missing"), {});
  const postflop = {} as PostflopChart;
  for (const category of POSTFLOP_CATEGORIES) {
    const rowSource = isObj(postflopSource[category]) ? postflopSource[category] : {};
    postflop[category] = { ...STARTER_CHART.postflop[category] };
    for (const situation of POSTFLOP_SITUATIONS) {
      const action = rowSource[situation];
      if (actionsFor(situation).includes(action as PostflopAction)) postflop[category][situation] = action as PostflopAction;
      else errors.push(`postflop.${category}.${situation} is not an action allowed there`);
    }
  }

  const shortStackBB = SHORT_STACK_CHOICES.find((choice) => choice === source.shortStackBB);
  if (shortStackBB === undefined) errors.push(`shortStackBB must be one of ${SHORT_STACK_CHOICES.join(", ")}`);

  return {
    config: {
      kind: "chart",
      ranges: parseRanges(source.ranges, errors),
      postflop,
      shortStackBB: shortStackBB ?? (STARTER_CHART.shortStackBB as ShortStackBB),
    },
    errors,
  };
}
