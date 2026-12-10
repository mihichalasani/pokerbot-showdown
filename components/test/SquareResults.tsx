"use client";

import { POSTFLOP_CATEGORIES, POSTFLOP_SITUATIONS } from "@/lib/bot/chartConfig";
import { CATEGORY_LABELS, SITUATION_LABELS } from "@/lib/bot/chartWords";
import type { ChartCellStats } from "@/lib/sim/chartCellStats";

/** Jerome's wording, Dec 10. */
export const COULD_BE_LUCK = "could be luck";
export const COULD_BE_LUCK_TIP = "Used fewer than 30 times, or the result is too close to zero to tell apart from luck.";

const cellStyle = { padding: 8, borderBottom: "2px solid var(--fold)", textAlign: "left" } as const;
/** "+1.2 BB", "−0.4 BB", or "0.0 BB" for anything that rounds to zero. */
function signed(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded).toFixed(1)} BB`;
}

function Square({ stats }: { stats: ChartCellStats }) {
  const background = stats.couldBeLuck ? "#fff" : stats.averageBB > 0 ? "#ddf6ea" : "#ffe7e1";
  return (
    <td style={{ ...cellStyle, background }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>
        {stats.uses ? signed(stats.averageBB) : "–"}
      </div>
      <div style={{ fontSize: 12 }}>used {stats.uses} {stats.uses === 1 ? "time" : "times"}</div>
      {stats.couldBeLuck && (
        <div style={{ fontSize: 12, fontWeight: 700 }} title={COULD_BE_LUCK_TIP} aria-label={`${COULD_BE_LUCK}: ${COULD_BE_LUCK_TIP}`} tabIndex={0}>
          {COULD_BE_LUCK} ⓘ
        </div>
      )}
    </td>
  );
}

/** What each chart square won or lost per time used in the practice run, in big blinds. */
export function SquareResults({ squares }: { squares: ChartCellStats[] }) {
  const find = (category: string, situation: string) =>
    squares.find((stats) => stats.square.category === category && stats.square.situation === situation)!;
  return (
    <section className="panel" aria-labelledby="squares-h" style={{ padding: 20, display: "grid", gap: 10 }}>
      <h2 id="squares-h" style={{ fontSize: 22 }}>Your chart squares</h2>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Chips won or lost each time a square was used, in big blinds.</p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <td style={cellStyle} />
              {POSTFLOP_SITUATIONS.map((situation) => (
                <th key={situation} scope="col" style={{ ...cellStyle, fontSize: 13 }}>{SITUATION_LABELS[situation]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {POSTFLOP_CATEGORIES.map((category) => (
              <tr key={category}>
                <th scope="row" style={{ ...cellStyle, fontSize: 14 }}>{CATEGORY_LABELS[category]}</th>
                {POSTFLOP_SITUATIONS.map((situation) => <Square key={situation} stats={find(category, situation)} />)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
