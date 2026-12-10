"use client";

import { useState } from "react";
import { RobotFace } from "@/components/RobotFace";
import { runScrimmage } from "@/lib/client/gmRuns";
import type { useEvent } from "@/lib/client/useEvent";
import type { usePool } from "@/lib/client/usePool";
import { SCRIMMAGE_GAMES } from "@/lib/sim/formats";
import { scrimmageRates } from "@/lib/sim/scrimmageRates";

type Props = { ev: ReturnType<typeof useEvent>; headers: Record<string, string>; pool: ReturnType<typeof usePool> };
const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Run a scrimmage now (the projector also runs one every 15 minutes) and see the last one. */
export function ScrimmagePanel({ ev, headers, pool }: Props) {
  const [error, setError] = useState("");
  const last = ev.data?.scrimmage;
  const rates = last ? scrimmageRates(last.standings, last.games) : [];

  async function go() {
    setError("");
    try {
      await runScrimmage(headers, pool.run);
      await ev.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The scrimmage failed");
    }
  }

  return (
    <section className="panel" aria-labelledby="scrim-h" style={{ padding: 20, display: "grid", gap: 12, alignContent: "start" }}>
      <h2 id="scrim-h" style={{ fontSize: 22 }}>Scrimmage</h2>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Every saved bot plays {SCRIMMAGE_GAMES.toLocaleString()} games. Teams and the screen see the standings, never anyone&apos;s settings.</p>
      <button type="button" className="btn btn-primary" onClick={() => void go()} disabled={pool.running}>
        {pool.running ? `Playing... ${pool.done} of ${pool.total}` : "Run a scrimmage now"}
      </button>
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
      {last && (
        <div style={{ display: "grid", gap: 6 }}>
          <strong>Scrimmage {last.n} at {time(last.at)}</strong>
          <ol style={{ margin: 0, paddingLeft: 22, display: "grid", gap: 4 }}>
            {last.standings.slice(0, 5).map((s, index) => (
              <li key={s.id}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <RobotFace color={s.color} size={20} /> {s.name} <span className="muted">· {rates[index].winRate}% ({rates[index].lowest} to {rates[index].highest}%)</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
