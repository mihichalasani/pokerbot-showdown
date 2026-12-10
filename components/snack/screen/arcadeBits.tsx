import type { PublicEvent } from "@/lib/event";
import { ARCADE, ARCADE_TEXT } from "../arcade";
import { SnackSprite } from "../SnackSprite";

// Pieces shared by the Snack Squad projector screens. Visual only.

/** A full-stage arcade screen: night background, pixel font, and the bob animation sprites use. */
export function ArcadeScreen({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ height: "100%", boxSizing: "border-box", background: ARCADE.night, color: ARCADE.cream, ...ARCADE_TEXT, ...style }}>
      <style>{"@keyframes snack-bob{0%{transform:translateY(0)}50%{transform:translateY(-6px)}}"}</style>
      {children}
    </div>
  );
}

/** The orange title bar with the red underline, from the mockups. */
export function ArcadeBar({ children, size = 34 }: { children: React.ReactNode; size?: number }) {
  return (
    <div style={{ display: "inline-block", background: ARCADE.orange, color: ARCADE.night, padding: "6px 22px", borderBottom: `6px solid ${ARCADE.red}`, fontSize: size, fontWeight: 700, letterSpacing: 3 }}>
      {children}
    </div>
  );
}

/** A dark inset panel. */
export function ArcadePanel({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <div style={{ background: ARCADE.ink, padding: "12px 16px", ...style }}>{children}</div>;
}

// Up to 8 teams sit in two rows of four, big enough to read from the back of the room; more teams shrink.
const ROSTER_WIDE = { width: 236, pixel: 5, font: 19 };
const ROSTER_SMALL = { width: 176, pixel: 3, font: 16 };
const ROSTER_WIDE_MAX = 8;

/** Every team's snack and name, bobbing one after another. */
export function SnackRoster({ teams }: { teams: PublicEvent["teams"] }) {
  const size = teams.length <= ROSTER_WIDE_MAX ? ROSTER_WIDE : ROSTER_SMALL;
  const pixel = size.pixel;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "14px 22px", justifyContent: "center", maxWidth: size.width * 4 + 22 * 3 + 2 }}>
      {teams.map((team, index) => (
        <div key={team.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: size.width }}>
          <div style={{ animation: `snack-bob 1s steps(1, end) ${(index % 4) * 0.25}s infinite` }}>
            <SnackSprite color={team.color} look={team.look} pixel={pixel} label={`${team.name}'s snack`} />
          </div>
          <span style={{ maxWidth: "100%", padding: "2px 8px", background: ARCADE.ink, borderLeft: `6px solid ${team.color}`, fontSize: size.font, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{team.name}</span>
        </div>
      ))}
    </div>
  );
}
