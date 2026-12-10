"use client";

import { useId, useState } from "react";
import {
  actionsFor, type ChartConfig, type PostflopAction, type PostflopCategory, type PostflopSituation,
  POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS, SHORT_STACK_CHOICES, type ShortStackBB,
} from "@/lib/bot/chartConfig";
import { actionLabel, CATEGORY_LABELS, SITUATION_LABELS } from "@/lib/bot/chartWords";
import { HelpButton, HelpPanel } from "./Help";

type Update = (fn: (config: ChartConfig) => ChartConfig) => void;

const cellStyle = { padding: 6, borderBottom: "2px solid var(--fold)" } as const;

/** The v2 post-flop chart: one action per hand category and betting situation, plus the short-stack limit. */
export function ChartEditor({ config, update, note }: { config: ChartConfig; update: Update; note?: string }) {
  const [help, setHelp] = useState<"chart" | "shortStackChart" | null>(null);
  const helpId = useId();
  const toggle = (topic: "chart" | "shortStackChart") => setHelp((open) => (open === topic ? null : topic));
  const setSquare = (category: PostflopCategory, situation: PostflopSituation, action: PostflopAction) =>
    update((current) => ({
      ...current,
      postflop: { ...current.postflop, [category]: { ...current.postflop[category], [situation]: action } },
    }));

  return (
    <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 style={{ fontSize: 19 }}>After the flop</h3>
        <HelpButton topic="chart" open={help === "chart"} onClick={() => toggle("chart")} controls={helpId} />
      </div>
      {help === "chart" && <HelpPanel topic="chart" id={helpId} />}
      {note && <p role="status" style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{note}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <td style={cellStyle} />
              {POSTFLOP_SITUATIONS.map((situation) => (
                <th key={situation} scope="col" style={{ ...cellStyle, fontSize: 13, textAlign: "left" }}>{SITUATION_LABELS[situation]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {POSTFLOP_CATEGORIES.map((category) => (
              <tr key={category}>
                <th scope="row" style={{ ...cellStyle, fontSize: 14, textAlign: "left" }}>{CATEGORY_LABELS[category]}</th>
                {POSTFLOP_SITUATIONS.map((situation) => (
                  <td key={situation} style={cellStyle}>
                    <select
                      className="select"
                      aria-label={`${CATEGORY_LABELS[category]}, ${SITUATION_LABELS[situation]}`}
                      value={config.postflop[category][situation]}
                      onChange={(event) => setSquare(category, situation, event.target.value as PostflopAction)}
                    >
                      {actionsFor(situation).map((action) => (
                        <option key={action} value={action}>{actionLabel(action, situation)}</option>
                      ))}
                    </select>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 15 }}>
        Short stack
        <select
          className="select" value={config.shortStackBB}
          onChange={(event) => update((current) => ({ ...current, shortStackBB: Number(event.target.value) as ShortStackBB }))}
        >
          {SHORT_STACK_CHOICES.map((choice) => <option key={choice} value={choice}>{choice} BB</option>)}
        </select>
      </label>
        <HelpButton topic="shortStackChart" open={help === "shortStackChart"} onClick={() => toggle("shortStackChart")} controls={helpId} />
      </div>
      {help === "shortStackChart" && <HelpPanel topic="shortStackChart" id={helpId} />}
    </div>
  );
}
