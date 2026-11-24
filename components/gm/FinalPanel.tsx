"use client";

import Link from "next/link";
import { useState } from "react";
import { runFinal } from "@/lib/client/gmRuns";
import type { useEvent } from "@/lib/client/useEvent";
import type { usePool } from "@/lib/client/usePool";
import { FINAL_GAMES } from "@/lib/sim/formats";

type Props = { ev: ReturnType<typeof useEvent>; headers: Record<string, string>; pool: ReturnType<typeof usePool> };

/** Run the final once bots are locked: seed from the room, every team plays FINAL_GAMES, result uploaded for /screen. */
export function FinalPanel({ ev, headers, pool }: Props) {
  const [seed, setSeed] = useState("");
  const [error, setError] = useState("");
  const locked = ev.data?.locked ?? false;
  const ready = ev.data?.finalReady ?? false;

  async function go() {
    if (ready && !confirm("Run the final again? The new result replaces the old one.")) return;
    setError("");
    try {
      await runFinal(headers, pool.run, seed.trim());
      await ev.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The final failed");
    }
  }

  return (
    <section className="panel" aria-labelledby="final-h" style={{ padding: 20, display: "grid", gap: 12, alignContent: "start" }}>
      <h2 id="final-h" style={{ fontSize: 22 }}>The final</h2>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        Ask the room for a few numbers and type them in as the seed. Every team plays {FINAL_GAMES.toLocaleString()} games; same seed and bots, same result.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <label className="label" htmlFor="seed">Seed</label>
        <input id="seed" className="input" value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="4-17-22" style={{ width: 150 }} />
        <button type="button" className="btn btn-primary" onClick={() => void go()} disabled={!locked || !seed.trim() || pool.running}>
          {pool.running ? `Playing... ${pool.done.toLocaleString()} of ${pool.total.toLocaleString()}` : "Run the final"}
        </button>
      </div>
      {!locked && <p style={{ margin: 0, fontSize: 14 }}>Lock the bots first.</p>}
      {ready && !pool.running && (
        <p style={{ margin: 0, fontSize: 14 }}>
          <strong>The final is ready.</strong> The winner stays hidden until the show. Click &quot;Show the final&quot; above, and open <Link href="/screen">/screen</Link> on the projector.
        </p>
      )}
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
