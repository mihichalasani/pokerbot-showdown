import { useMemo } from "react";
import { RobotFace } from "@/components/RobotFace";
import { standingsFromTotals } from "@/lib/finalTotals";
import type { FinalResult } from "@/lib/server/final";
import { Card, Sticker } from "./bits";

// Podium order left to right: 2nd, 1st, 3rd. Heights in px.
const PODIUM = [{ place: 1, height: 150, color: "var(--tomato)" }, { place: 0, height: 210, color: "var(--sun)" }, { place: 2, height: 110, color: "var(--mint)" }];

/** Final standings: a podium for the top 3, everyone else below. */
export function ResultsView({ final }: { final: FinalResult }) {
  const { meta, checkpoints } = final;
  const standings = useMemo(() => standingsFromTotals(meta.teams, checkpoints.at(-1) ?? null), [meta, checkpoints]);
  const rest = standings.slice(3);
  return (
    <div style={{ height: "100%", boxSizing: "border-box", padding: "24px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <Sticker size={40}>Final results</Sticker>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 24, flexGrow: 1 }}>
        {PODIUM.map(({ place, height, color }) => {
          const s = standings[place];
          if (!s) return <div key={place} style={{ width: 230 }} />;
          const t = meta.teams[s.index];
          return (
            <div key={place} style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <RobotFace color={t.color} size={place === 0 ? 110 : 84} />
              <strong style={{ fontSize: place === 0 ? 28 : 22, textAlign: "center", textShadow: "3px 3px 0 var(--ink)" }}>{t.name}</strong>
              <span style={{ fontSize: 18 }}>{s.wins.toLocaleString()} wins</span>
              <div style={{ width: "100%", height, background: color, color: "var(--ink)", border: "4px solid var(--ink)", borderRadius: "16px 16px 0 0", display: "grid", placeItems: "center", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 64 }}>
                {place + 1}
              </div>
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <Card style={{ width: "100%", boxSizing: "border-box", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "6px 20px", padding: "12px 18px" }}>
          {rest.map((s, i) => (
            <div key={meta.teams[s.index].id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16 }}>
              <strong style={{ width: 24 }}>{i + 4}</strong>
              <RobotFace color={meta.teams[s.index].color} size={22} />
              <span style={{ flexGrow: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</span>
              <span>{s.wins.toLocaleString()}</span>
            </div>
          ))}
        </Card>
      )}
      <div style={{ fontSize: 14, opacity: 0.85 }}>{meta.games.toLocaleString()} games · seed {meta.seed} · most wins takes it, ties to the better average finish</div>
    </div>
  );
}
