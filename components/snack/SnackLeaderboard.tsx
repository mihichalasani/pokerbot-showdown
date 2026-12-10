import type { Look } from "@/lib/snackLook";
import { useMemo } from "react";
import { type Checkpoint, checkpointAt, standingsFromTotals } from "@/lib/finalTotals";
import type { FinalTeam } from "@/lib/server/final";
import { ARCADE } from "./arcade";
import { SnackSprite } from "./SnackSprite";

const MAX_ROWS = 10;
const PROGRESS_BLOCKS = 10;

/** The final's standings, arcade style. Same numbers and words as components/screen/Leaderboard.tsx. */
export function SnackLeaderboard({ teams, looks, checkpoints, revealed, total }: { teams: FinalTeam[]; looks: Record<string, Look>; checkpoints: Checkpoint[]; revealed: number; total: number }) {
  const shown = checkpointAt(checkpoints, revealed);
  const standings = useMemo(() => standingsFromTotals(teams, shown), [teams, shown]);
  const played = shown?.games ?? 0;
  const lit = Math.round((played / total) * PROGRESS_BLOCKS);
  return (
    <section aria-label="Leaderboard" style={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ background: ARCADE.ink, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, color: ARCADE.orange }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, font: "inherit" }}>Leaderboard</h2><span>Wins</span>
        </div>
        {standings.slice(0, MAX_ROWS).map((standing, index) => (
          <div key={teams[standing.index].id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 17, color: index === 0 && played > 0 ? ARCADE.yellow : ARCADE.cream }}>
            <span style={{ width: 22 }}>{index + 1}</span>
            <SnackSprite color={teams[standing.index].color} look={looks[teams[standing.index].id]} pixel={1} label={`${standing.name}'s snack`} />
            <span style={{ flexGrow: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{standing.name}</span>
            <span style={{ fontWeight: 700 }}>{standing.wins.toLocaleString()}</span>
          </div>
        ))}
      </div>
      <div style={{ background: ARCADE.ink, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontSize: 14, color: ARCADE.muted }}>Games played</span>
        <span style={{ fontSize: 24, fontWeight: 700 }}>{played.toLocaleString()} / {total.toLocaleString()}</span>
        <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(${PROGRESS_BLOCKS}, minmax(0, 1fr))`, gap: 3 }}>
          {Array.from({ length: PROGRESS_BLOCKS }, (_, index) => <span key={index} style={{ height: 12, background: index < lit ? ARCADE.green : ARCADE.plum }} />)}
        </div>
      </div>
      <div style={{ marginTop: "auto", fontSize: 13, color: ARCADE.muted }}>Most wins takes it. Ties go to the better average finish.</div>
    </section>
  );
}
