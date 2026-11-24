import { RobotFace } from "./RobotFace";

/** Logo, team name in its robot color, and whatever controls the page puts on the right. */
export function TopBar({ team, children }: { team: { name: string; color: string }; children?: React.ReactNode }) {
  return (
    <header className="panel" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px 20px", padding: "10px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <RobotFace color={team.color} size={42} />
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, lineHeight: 1.1 }}>Pokerbot Showdown</div>
          <div className="muted" style={{ fontSize: 14 }}>{team.name}</div>
        </div>
      </div>
      {children}
    </header>
  );
}
