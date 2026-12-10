import { PlayingCard } from "@/components/PlayingCard";
import { RobotFace } from "@/components/RobotFace";
import { handName } from "@/lib/poker/evaluate";
import type { HandLog } from "@/lib/poker/tournament";
import type { HandEvent, Street } from "@/lib/poker/types";

const STREET_NAMES: Record<Street, string> = { preflop: "Before the flop", flop: "Flop", turn: "Turn", river: "River" };

function describe(e: Extract<HandEvent, { t: "act" }>): string {
  const allIn = e.allIn ? " (all-in)" : "";
  if (e.action === "fold") return "folds";
  if (e.action === "check") return "checks";
  if (e.action === "call") return `calls ${e.amount}${allIn}`;
  if (e.action === "bet") return `bets ${e.to}${allIn}`;
  return `raises to ${e.to}${allIn}`;
}

/** One hand, step by step: everyone's cards (bots have no secrets here), each action, and why your bot did what it did. */
export function HandReplay({ log, names, colors, you }: { log: HandLog; names: string[]; colors: string[]; you: number }) {
  const dealt = log.stacks.flatMap((s, seat) => (s > 0 ? [seat] : []));
  const lines: React.ReactNode[] = [<h4 key="pre" style={{ margin: "6px 0 0" }}>{STREET_NAMES.preflop}</h4>];
  log.events.forEach((e, k) => {
    if (e.t === "deal") {
      lines.push(
        <h4 key={k} style={{ margin: "10px 0 0", display: "flex", alignItems: "center", gap: 6 }}>
          {STREET_NAMES[e.street]} {e.cards.map((c) => <PlayingCard key={c} card={c} />)}
        </h4>,
      );
    } else if (e.t === "act") {
      const mine = e.p === you;
      lines.push(
        <div key={k} style={{ padding: mine ? "6px 10px" : "2px 10px", borderRadius: 10, background: mine ? "var(--tint-warm)" : "transparent", border: mine ? "2px solid var(--ink)" : "none" }}>
          <strong>{names[e.p]}</strong> {describe(e)}
          {e.reason && <div className={mine ? "" : "muted"} style={{ fontSize: 13 }}>{e.reason.text}</div>}
        </div>,
      );
    } else if (e.t === "show") {
      lines.push(<div key={k} style={{ padding: "2px 10px" }}><strong>{names[e.p]}</strong> shows {handName(e.value).toLowerCase()}</div>);
    } else if (e.t === "win") {
      lines.push(<div key={k} style={{ padding: "2px 10px", fontWeight: 700 }}>{names[e.p]} wins {e.amount}</div>);
    }
  });

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div className="muted" style={{ fontSize: 14 }}>
        Hand {log.handNo + 1} · blinds {log.sb}/{log.bb}{log.ante ? ` · ante ${log.ante}` : ""}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 8 }}>
        {dealt.map((seat) => (
          <div key={seat} style={{ display: "flex", alignItems: "center", gap: 8, padding: 8, border: seat === you ? "3px solid var(--ink)" : "2px solid var(--ink)", borderRadius: 12, background: seat === you ? "var(--tint-warm)" : "var(--paper)" }}>
            <RobotFace color={colors[seat]} size={30} />
            <div style={{ minWidth: 0, flexGrow: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {names[seat]}{seat === log.button ? " (dealer)" : ""}
              </div>
              <div style={{ fontSize: 13 }} className="muted">{log.stacks[seat]} chips</div>
            </div>
            <div style={{ display: "flex", gap: 2 }}>{log.hole[seat].map((c) => <PlayingCard key={c} card={c} />)}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gap: 4, fontSize: 15 }}>{lines}</div>
    </div>
  );
}
