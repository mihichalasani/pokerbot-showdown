import type { Look } from "@/lib/snackLook";
import type { Frame, SeatView } from "@/lib/replay/frames";
import { ARCADE } from "./arcade";
import { PixelCard } from "./PixelCard";
import { SnackSprite } from "./SnackSprite";

// The arcade table for the projector final. Same frame and words as components/table/PokerTable.tsx;
// only the look differs. Laid out in px; seats spread around an oval, first seat at the bottom.

const W = 860;
const H = 548;
const CX = W / 2;
const CY = H / 2 - 8;
const STEP = 10; // the oval is drawn in 10 px rows, for the pixel look
const SEAT_RX = 360;
const SEAT_RY = 200;
const SEAT_W = 156;

/** Horizontal strips that make a stepped oval, like the mockup's table. */
function ovalRows(rx: number, ry: number): { top: number; left: number; width: number }[] {
  const rows = [];
  for (let y = -ry; y < ry; y += STEP) {
    const middle = (y + STEP / 2) / ry;
    const half = Math.round((rx * Math.sqrt(Math.max(0, 1 - middle * middle))) / STEP) * STEP;
    if (half > 0) rows.push({ top: CY + y, left: CX - half, width: half * 2 });
  }
  return rows;
}
const RIM = ovalRows(300, 160);
const FELT = ovalRows(288, 148);

const place = (seat: number, seats: number, scale = 1) => {
  const angle = Math.PI / 2 + (2 * Math.PI * seat) / seats;
  return { x: CX + SEAT_RX * scale * Math.cos(angle), y: CY + SEAT_RY * scale * Math.sin(angle) };
};

function Seat({ seat, name, color, look, acting, dealer }: { seat: SeatView; name: string; color: string; look?: Look; acting: boolean; dealer: boolean }) {
  const won = !!seat.won;
  const tag = won ? `+${seat.won}` : seat.shown ?? seat.tag;
  const highlight = acting || won;
  return (
    <div style={{ width: SEAT_W, display: "flex", alignItems: "flex-end", gap: 6, opacity: !seat.inHand || (seat.folded && !won) ? 0.5 : 1 }}>
      <SnackSprite color={color} look={look} pixel={3} bob={acting} label={`${name}'s snack`} />
      <div style={{ minWidth: 0, flexGrow: 1, display: "grid", gap: 3 }}>
        {tag && seat.inHand && (
          <span style={{ justifySelf: "start", maxWidth: "100%", padding: "1px 6px", background: won ? ARCADE.yellow : ARCADE.cream, color: ARCADE.ink, fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", boxShadow: `2px 2px 0 ${ARCADE.ink}` }}>
            {tag}
          </span>
        )}
        {seat.inHand && <div style={{ display: "flex", gap: 3 }}>{seat.cards.map((card) => <PixelCard key={card} card={card} />)}</div>}
        <div style={{ padding: "1px 6px", background: highlight ? ARCADE.yellow : ARCADE.ink, color: highlight ? ARCADE.ink : ARCADE.cream, fontSize: 13, lineHeight: 1.25 }}>
          <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", borderLeft: `6px solid ${color}`, paddingLeft: 4 }}>
            {dealer && <span aria-label="dealer">(D) </span>}{name}
          </div>
          <div style={{ fontWeight: 700 }}>{seat.inHand ? seat.stack.toLocaleString() : "out"}</div>
        </div>
      </div>
    </div>
  );
}

export function SnackTable({ frame, names, colors, looks }: { frame: Frame; names: string[]; colors: string[]; looks: (Look | undefined)[] }) {
  const seats = frame.seats.length;
  return (
    <div style={{ position: "relative", width: W, height: H, flexShrink: 0 }}>
      {RIM.map((row) => <div key={`rim${row.top}`} style={{ position: "absolute", height: STEP, background: ARCADE.cream, ...row }} />)}
      {FELT.map((row) => <div key={`felt${row.top}`} style={{ position: "absolute", height: STEP, background: row.top > CY + 108 ? ARCADE.feltShade : ARCADE.felt, ...row }} />)}
      <div style={{ position: "absolute", left: CX - 160, top: CY - 58, width: 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: 5 }, (_, index) => <PixelCard key={index} card={frame.board[index]} size="lg" />)}
        </div>
        <div style={{ padding: "2px 16px", background: ARCADE.orange, color: ARCADE.night, fontSize: 20, fontWeight: 700 }}>
          Pot {frame.pot.toLocaleString()}
        </div>
      </div>
      {frame.seats.map((seat, index) => {
        const spot = place(index, seats);
        const chip = place(index, seats, 0.55);
        return (
          <div key={index}>
            {seat.bet > 0 && (
              <span style={{ position: "absolute", left: chip.x, top: chip.y, transform: "translate(-50%, -50%)", padding: "0 6px", background: ARCADE.ink, color: ARCADE.yellow, fontSize: 14, fontWeight: 700 }}>
                {seat.bet.toLocaleString()}
              </span>
            )}
            <div style={{ position: "absolute", left: spot.x, top: spot.y, transform: "translate(-50%, -50%)" }}>
              <Seat seat={seat} name={names[index]} color={colors[index]} look={looks[index]} acting={frame.actor === index} dealer={frame.button === index} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
