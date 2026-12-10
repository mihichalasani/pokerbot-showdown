import type { Look } from "@/lib/snackLook";
import { useMemo } from "react";
import { standingsFromTotals } from "@/lib/finalTotals";
import type { FinalResult } from "@/lib/server/final";
import { ARCADE } from "../arcade";
import { SnackSprite } from "../SnackSprite";
import { ArcadeBar, ArcadePanel, ArcadeScreen } from "./arcadeBits";

// Podium order left to right: 2nd, 1st, 3rd. Heights in px, stepped in 10 px for the pixel look.
const PODIUM_WIDTH = 300; // wide enough for "Mihika & Prabhav" on one line at the winner's size
const PODIUM = [{ place: 1, height: 150, color: ARCADE.cream }, { place: 0, height: 210, color: ARCADE.yellow }, { place: 2, height: 110, color: ARCADE.orange }];

/** Final standings, arcade style. Same numbers and words as components/screen/ResultsView.tsx. */
export function SnackResultsView({ final, looks }: { final: FinalResult; looks: Record<string, Look> }) {
  const { meta, checkpoints } = final;
  const standings = useMemo(() => standingsFromTotals(meta.teams, checkpoints.at(-1) ?? null), [meta, checkpoints]);
  const rest = standings.slice(3);
  return (
    <ArcadeScreen style={{ padding: "24px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <ArcadeBar size={40}>Final results</ArcadeBar>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 28, flexGrow: 1 }}>
        {PODIUM.map(({ place, height, color }) => {
          const standing = standings[place];
          if (!standing) return <div key={place} style={{ width: PODIUM_WIDTH }} />;
          const team = meta.teams[standing.index];
          return (
            <div key={place} style={{ width: PODIUM_WIDTH, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <SnackSprite color={team.color} look={looks[team.id]} pixel={place === 0 ? 6 : 4} bob={place === 0} label={`${team.name}'s snack`} />
              <strong style={{ fontSize: place === 0 ? 28 : 22, textAlign: "center", color: place === 0 ? ARCADE.yellow : ARCADE.cream }}>{team.name}</strong>
              <span style={{ fontSize: 18 }}>{standing.wins.toLocaleString()} wins</span>
              <div style={{ width: "100%", height, background: color, color: ARCADE.night, boxShadow: `0 8px 0 ${ARCADE.ink}`, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 64 }}>
                {place + 1}
              </div>
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <ArcadePanel style={{ width: "100%", boxSizing: "border-box", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "6px 20px" }}>
          {rest.map((standing, index) => (
            <div key={meta.teams[standing.index].id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 17 }}>
              <strong style={{ width: 24 }}>{index + 4}</strong>
              <SnackSprite color={meta.teams[standing.index].color} look={looks[meta.teams[standing.index].id]} pixel={1} label={`${standing.name}'s snack`} />
              <span style={{ flexGrow: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{standing.name}</span>
              <span>{standing.wins.toLocaleString()}</span>
            </div>
          ))}
        </ArcadePanel>
      )}
      <div style={{ fontSize: 14, color: ARCADE.muted }}>{meta.games.toLocaleString()} games · seed {meta.seed} · most wins takes it, ties to the better average finish</div>
    </ArcadeScreen>
  );
}
