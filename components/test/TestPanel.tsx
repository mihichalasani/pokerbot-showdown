"use client";

import { RobotFace } from "@/components/RobotFace";
import { HOUSE_BOTS, type HouseBot } from "@/lib/bot/house";
import { TEST_GAMES } from "@/lib/sim/formats";

type Id = HouseBot["id"];

interface Props {
  opponents: Id[];
  setOpponents: (ids: Id[]) => void;
  onRun: () => void;
  running: boolean;
  done: number;
  total: number;
  error: string;
}

/** Pick house bots to play against and run the test. */
export function TestPanel({ opponents, setOpponents, onRun, running, done, total, error }: Props) {
  const toggle = (id: Id) =>
    setOpponents(opponents.includes(id) ? opponents.filter((o) => o !== id) : [...opponents, id]);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <h2 style={{ fontSize: 22 }}>Practice match</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        {HOUSE_BOTS.map((b) => {
          const on = opponents.includes(b.id);
          return (
            <button
              key={b.id} type="button" aria-pressed={on} title={b.blurb}
              disabled={on && opponents.length === 1} // keep at least one opponent
              onClick={() => toggle(b.id)} className="btn btn-small"
              style={{ display: "flex", alignItems: "center", gap: 6, textAlign: "left", minHeight: 44, background: on ? "var(--paper)" : "var(--fold)", opacity: on ? 1 : 0.7, boxShadow: on ? "var(--shadow-sm)" : "none" }}
            >
              <RobotFace color={b.color} size={26} />
              <span>{b.name}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary" onClick={onRun} disabled={running} style={{ minHeight: 52, fontFamily: "var(--display-font)", fontSize: 19 }}>
        {running ? `Playing... ${done} of ${total}` : `Run ${(total || TEST_GAMES).toLocaleString("en-US")} games`}
      </button>
      {running && (
        <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Test progress" style={{ height: 12, border: "2px solid var(--ink)", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${total ? (done / total) * 100 : 0}%`, background: "var(--tomato)", transition: "width 120ms" }} />
        </div>
      )}
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>Same decks every run, so a change in results comes from a change to your bot. Running a test saves your bot first.</p>
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </div>
  );
}
