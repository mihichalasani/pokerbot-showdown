import type { Look } from "@/lib/snackLook";
import { RobotFace } from "./RobotFace";
import { SnackSprite } from "./snack/SnackSprite";

/**
 * Logo, team name in its robot color, and whatever controls the page puts on the right.
 * `snack` (v2) shows the team's snack in place of the robot; pass the team's look, or null for its color's snack.
 */
export function TopBar({ team, snack, children }: { team: { name: string; color: string }; snack?: Look | null; children?: React.ReactNode }) {
  return (
    <header className="panel" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px 20px", padding: "10px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {snack === undefined ? <RobotFace color={team.color} size={42} /> : <SnackSprite color={team.color} look={snack ?? undefined} pixel={2} label={`${team.name}'s snack`} />}
        <div>
          <div className="topbar-title" style={{ fontSize: 22, lineHeight: 1.1 }}>Pokerbot Showdown</div>
          <div className="muted" style={{ fontSize: 14 }}>{team.name}</div>
        </div>
      </div>
      {children}
    </header>
  );
}
