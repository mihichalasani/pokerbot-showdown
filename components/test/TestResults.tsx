"use client";

import type { TestResult } from "@/lib/sim/testRun";
import { ordinal } from "./ChipChart";
import { summarizeWinRate } from "./winRateSummary";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const TILE_COLORS = ["var(--tint-bad)", "var(--tint-warm)", "var(--tint-sky)", "var(--tint-good)", "var(--tint-lilac)"];

/** Green or red only when the whole luck range is above or below an average bot. */
const VERDICTS = {
  above: { background: "var(--tint-good)", text: "Better than an average bot, even allowing for luck." },
  below: { background: "var(--tint-bad)", text: "Worse than an average bot, even allowing for luck." },
  close: { background: "var(--tint-warm)", text: "Too close to an average bot to tell apart from luck." },
};

/** Headline win rate, stat tiles, how often each place happened, and coach notes. */
export function TestResults({ r }: { r: TestResult }) {
  const summary = summarizeWinRate(r);
  const verdict = VERDICTS[summary.verdict];
  const tiles = [
    { label: "Hands played", value: pct(r.stats.vpip) },
    { label: "Raises before the flop", value: pct(r.stats.pfr) },
    { label: "Bets or raises after", value: pct(r.stats.aggression) },
    { label: "Folds to a bet", value: pct(r.stats.foldToBet) },
    { label: "Showdowns won", value: pct(r.stats.showdownWin) },
    { label: "Average finish", value: r.avgFinish.toFixed(1) },
  ];
  const most = Math.max(...r.placeCounts, 1);

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ padding: "12px 14px", border: "var(--line)", borderRadius: 16, background: verdict.background, display: "grid", gap: 4 }}>
        <div style={{ fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 30, lineHeight: 1.1 }}>
          Won {r.wins} of {r.games}
        </div>
        <div style={{ fontSize: 14 }}>
          That&apos;s {summary.winRate}%. An average bot at this table wins {summary.average}%.
        </div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{verdict.text}</div>
        <div className="muted" style={{ fontSize: 13 }}>
          Luck alone could put this bot anywhere from {summary.lowest}% to {summary.highest}%.
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        {tiles.map((t, i) => (
          <div key={t.label} style={{ padding: "8px 10px", border: "2px solid var(--ink)", borderRadius: 12, background: TILE_COLORS[i % TILE_COLORS.length] }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{t.label}</div>
            <div style={{ fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 22 }}>{t.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gap: 4 }} role="list" aria-label="How often you finished in each place">
        {r.placeCounts.map((n, i) => (
          <div key={i} role="listitem" style={{ display: "grid", gridTemplateColumns: "42px 1fr 34px", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span style={{ fontWeight: 700 }}>{ordinal(i + 1)}</span>
            <span style={{ height: 12, borderRadius: 6, background: "var(--fold)", overflow: "hidden" }}>
              <span style={{ display: "block", height: "100%", width: `${(n / most) * 100}%`, background: i === 0 ? "var(--tomato)" : "var(--blue)" }} />
            </span>
            <span style={{ textAlign: "right" }}>{n}</span>
          </div>
        ))}
      </div>

      {r.notes && <div style={{ display: "grid", gap: 8 }}>
        <h3 style={{ fontSize: 17 }}>Coach notes</h3>
        {r.notes.length === 0 && <p style={{ margin: 0, fontSize: 14 }}>Nothing stands out. Try a different mix of opponents, or change one setting at a time and compare.</p>}
        {r.notes.map((n, i) => (
          <p key={i} style={{ margin: 0, padding: "8px 12px", fontSize: 14, borderRadius: 12, border: "2px solid var(--ink)", background: n.tone === "good" ? "var(--tint-good)" : "var(--paper)" }}>
            <strong>{n.tone === "good" ? "Working: " : "Try: "}</strong>{n.text}
          </p>
        ))}
      </div>}
    </div>
  );
}
