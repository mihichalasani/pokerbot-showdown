import { FINAL_GAMES } from "@/lib/sim/formats";
import { ARCADE } from "../arcade";
import { ArcadeBar, ArcadeScreen, SnackRoster } from "./arcadeBits";

/** Between the lock and the final, arcade style. Same words as components/screen/LockedView.tsx. */
export function SnackLockedView({ teams, finalReady }: { teams: { id: string; name: string; color: string }[]; finalReady: boolean }) {
  return (
    <ArcadeScreen style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, padding: 40, textAlign: "center" }}>
      <ArcadeBar size={44}>Bots are locked!</ArcadeBar>
      <h1 style={{ font: "inherit", fontSize: 56, fontWeight: 700, lineHeight: 1.1, color: ARCADE.yellow, textShadow: `5px 5px 0 ${ARCADE.ink}` }}>
        {finalReady ? "The final is ready." : "The final is about to start."}
      </h1>
      <p style={{ margin: 0, fontSize: 24 }}>Every bot plays {FINAL_GAMES.toLocaleString("en-US")} tournaments. Most wins takes it.</p>
      <SnackRoster teams={teams} />
    </ArcadeScreen>
  );
}
