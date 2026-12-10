import { PlayingCard } from "@/components/PlayingCard";
import { RobotFace } from "@/components/RobotFace";
import type { Frame, SeatView } from "@/lib/replay/frames";

// One frame of a hand on a felt table, every card face up (bots have no secrets on the projector).
// Laid out in px for the 1280x720 stage; seats spread evenly around an ellipse, first seat at the bottom.

const W = 860;
const H = 548;
const CX = W / 2;
const CY = H / 2 - 4;
const RX = 338;
const RY = 214;
const SEAT_W = 168;

const place = (k: number, n: number, scale = 1) => {
  const a = Math.PI / 2 + (2 * Math.PI * k) / n;
  return { x: CX + RX * scale * Math.cos(a), y: CY + RY * scale * Math.sin(a) };
};

function Seat({ s, name, color, acting, dealer }: { s: SeatView; name: string; color: string; acting: boolean; dealer: boolean }) {
  const won = !!s.won;
  const bg = !s.inHand ? "var(--tint-out)" : won ? "var(--sun)" : acting ? "var(--tint-warm)" : s.folded ? "var(--tint-off)" : "var(--paper)";
  const tag = won ? `+${s.won}` : s.shown ?? s.tag;
  return (
    <div style={{
      width: SEAT_W, boxSizing: "border-box", padding: "6px 8px", border: `3px ${s.inHand ? "solid" : "dashed"} var(--ink)`, borderRadius: 16,
      background: bg, color: "var(--text)", display: "grid", gap: 5, opacity: s.folded && !won ? 0.6 : 1,
      boxShadow: acting || won ? "5px 5px 0 var(--ink)" : "none", transform: acting ? "scale(1.06)" : "none", transition: "transform 150ms",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <RobotFace color={color} size={28} />
        <div style={{ minWidth: 0, lineHeight: 1.15, flexGrow: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
          <div style={{ fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 15 }}>{s.inHand ? s.stack.toLocaleString() : "out"}</div>
        </div>
        {dealer && <span aria-label="dealer" style={{ width: 22, height: 22, borderRadius: 999, border: "2px solid var(--ink)", background: "var(--paper)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 12 }}>D</span>}
      </div>
      {s.inHand && (
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          {s.cards.map((c) => <PlayingCard key={c} card={c} />)}
          {tag && (
            <span style={{ marginLeft: "auto", fontWeight: 800, fontSize: 11, padding: "2px 6px", border: "2px solid var(--ink)", borderRadius: 8, background: won ? "var(--ink)" : "var(--paper)", color: won ? "var(--sun)" : "var(--text)", whiteSpace: "nowrap", maxWidth: 84, overflow: "hidden", textOverflow: "ellipsis" }}>
              {tag}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function PokerTable({ frame, names, colors }: { frame: Frame; names: string[]; colors: string[] }) {
  const n = frame.seats.length;
  return (
    <div style={{ position: "relative", width: W, height: H, flexShrink: 0 }}>
      <div style={{ position: "absolute", left: 120, top: 118, width: 620, height: 304, boxSizing: "border-box", borderRadius: 152, background: "var(--mint)", border: "4px solid var(--ink)", boxShadow: "8px 8px 0 var(--ink)" }} />
      <div style={{ position: "absolute", left: CX - 210, top: CY - 66, width: 420, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div style={{ padding: "3px 14px", background: "var(--tomato)", color: "var(--text)", border: "3px solid var(--ink)", borderRadius: 999, fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 20 }}>
          Pot {frame.pot.toLocaleString()}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: 5 }, (_, i) => frame.board[i] !== undefined
            ? <PlayingCard key={i} card={frame.board[i]} size="lg" />
            : <span key={i} style={{ width: 58, height: 80, boxSizing: "border-box", border: "3px dashed rgba(22,22,43,0.45)", borderRadius: 10 }} />)}
        </div>
      </div>
      {frame.seats.map((s, k) => {
        const p = place(k, n);
        const chip = place(k, n, 0.58);
        return (
          <div key={k}>
            {s.bet > 0 && (
              <span style={{ position: "absolute", left: chip.x, top: chip.y, transform: "translate(-50%, -50%)", padding: "1px 8px", background: "var(--paper)", color: "var(--text)", border: "2px solid var(--ink)", borderRadius: 999, fontWeight: 800, fontSize: 13 }}>
                {s.bet.toLocaleString()}
              </span>
            )}
            <div style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%, -50%)" }}>
              <Seat s={s} name={names[k]} color={colors[k]} acting={frame.actor === k} dealer={frame.button === k} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
