import { useMemo } from "react";
import { RobotFace } from "@/components/RobotFace";
import { type Checkpoint, checkpointAt, standingsFromTotals } from "@/lib/finalTotals";
import type { FinalTeam } from "@/lib/server/final";

const MAX_ROWS = 10;

/** Standings as of the latest checkpoint within the first `revealed` games. Counts up while the featured game plays. */
export function Leaderboard({ teams, checkpoints, revealed, total }: { teams: FinalTeam[]; checkpoints: Checkpoint[]; revealed: number; total: number }) {
  const shown = checkpointAt(checkpoints, revealed);
  const standings = useMemo(() => standingsFromTotals(teams, shown), [teams, shown]);
  const played = shown?.games ?? 0;
  return (
    <section aria-label="Leaderboard" style={{ flexGrow: 1, minWidth: 0, padding: "14px 16px", background: "#fff", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 20, boxShadow: "6px 6px 0 var(--ink)", display: "flex", flexDirection: "column", gap: 6 }}>
      <h2 style={{ fontSize: 22 }}>Leaderboard</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700 }}>
        <span>Games played</span>
        <span style={{ flexGrow: 1, height: 12, border: "2px solid var(--ink)", borderRadius: 999, overflow: "hidden", background: "var(--sky)" }}>
          <span style={{ display: "block", height: "100%", width: `${(played / total) * 100}%`, background: "var(--tomato)" }} />
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>{played.toLocaleString()}/{total.toLocaleString()}</span>
      </div>
      <div style={{ display: "flex", fontSize: 12, fontWeight: 700, color: "var(--muted)", padding: "0 8px" }}>
        <span style={{ flexGrow: 1 }}>Team</span><span>Wins</span>
      </div>
      {standings.slice(0, MAX_ROWS).map((s, i) => (
        <div key={teams[s.index].id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", borderRadius: 10, background: i === 0 && played > 0 ? "#fff3cf" : "transparent" }}>
          <span style={{ width: 20, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17 }}>{i + 1}</span>
          <RobotFace color={teams[s.index].color} size={24} />
          <span style={{ flexGrow: 1, minWidth: 0, fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</span>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18 }}>{s.wins.toLocaleString()}</span>
        </div>
      ))}
      <div style={{ marginTop: "auto", fontSize: 12, color: "var(--muted)" }}>Most wins takes it. Ties go to the better average finish.</div>
    </section>
  );
}
