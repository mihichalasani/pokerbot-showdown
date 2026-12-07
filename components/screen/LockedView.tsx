import { FINAL_GAMES } from "@/lib/sim/formats";
import { Sticker, TeamGrid } from "./bits";

/** Between the lock and the final: the bots are frozen, the final is about to run. */
export function LockedView({ teams, finalReady }: { teams: { id: string; name: string; color: string }[]; finalReady: boolean }) {
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, padding: 40, boxSizing: "border-box", textAlign: "center" }}>
      <Sticker size={48}>Bots are locked!</Sticker>
      <h1 style={{ fontSize: 56, lineHeight: 1.1, textShadow: "5px 5px 0 var(--ink)" }}>
        {finalReady ? "The final is ready." : "The final is about to start."}
      </h1>
      <p style={{ margin: 0, fontSize: 24 }}>Every bot plays {FINAL_GAMES.toLocaleString("en-US")} tournaments. Most wins takes it.</p>
      <TeamGrid teams={teams} />
    </div>
  );
}
