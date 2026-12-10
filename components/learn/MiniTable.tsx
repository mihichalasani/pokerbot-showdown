import { seatGroup } from "@/lib/poker/position";
import type { SeatGroup } from "@/lib/poker/types";

export const GROUP_COLORS: Record<SeatGroup, string> = { early: "#ff8fb1", middle: "#ffc93c", late: "#31c48d", blinds: "#5fb4ff" };
export const GROUP_NAMES: Record<SeatGroup, string> = { early: "Early", middle: "Middle", late: "Late", blinds: "Blinds" };

/** Groups for every seat, using the same rule the bots use (lib/poker/position.ts). */
export function groupsFor(players: number, button: number): SeatGroup[] {
  const order = Array.from({ length: players }, (_, k) => (button + k) % players);
  const sb = players === 2 ? order[0] : order[1];
  const bb = players === 2 ? order[1] : order[2];
  return Array.from({ length: players }, (_, s) => seatGroup(order, s, sb, bb));
}

/** A small table: seats colored by group, the dealer button, and optionally one highlighted seat. */
export function MiniTable({ players, button, highlight, showGroups = true }: { players: number; button: number; highlight?: number; showGroups?: boolean }) {
  const groups = groupsFor(players, button);
  const label = showGroups
    ? `A table of ${players}. ${groups.map((g, s) => `Seat ${s + 1}: ${GROUP_NAMES[g]}${s === button ? " (dealer)" : ""}`).join(". ")}.`
    : `A table of ${players} with the dealer button on seat ${button + 1}${highlight !== undefined ? `, seat ${highlight + 1} highlighted` : ""}.`;
  return (
    <figure role="img" aria-label={label} style={{ margin: 0, position: "relative", width: "100%", maxWidth: 460, aspectRatio: "460 / 260" }}>
      <div style={{ position: "absolute", left: "16%", top: "18%", width: "68%", height: "64%", borderRadius: 999, background: "var(--mint)", border: "3px solid var(--ink)" }} />
      {groups.map((g, s) => {
        const a = Math.PI / 2 + (2 * Math.PI * s) / players;
        const lit = s === highlight;
        return (
          <div key={s} style={{
            position: "absolute", left: `${50 + 42 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%`, transform: "translate(-50%, -50%)",
            minWidth: 62, padding: "4px 6px", textAlign: "center", border: `${lit ? 4 : 2}px solid var(--ink)`, borderRadius: 12,
            background: showGroups ? GROUP_COLORS[g] : lit ? "var(--sun)" : "#fff", color: "var(--ink)", fontSize: 12, fontWeight: 700,
            boxShadow: lit ? "var(--shadow-sm)" : "none",
          }}>
            {s === button ? "Dealer" : showGroups ? GROUP_NAMES[g] : lit ? "This bot" : " "}
          </div>
        );
      })}
    </figure>
  );
}
