"use client";

import { useEffect, useRef } from "react";
import { RobotFace } from "@/components/RobotFace";
import { scrimmageSlot } from "@/lib/event";
import { runScrimmage } from "@/lib/client/gmRuns";
import { clock, type useEvent } from "@/lib/client/useEvent";
import { usePool } from "@/lib/client/usePool";
import { SCRIMMAGE_GAMES } from "@/lib/sim/formats";
import { scrimmageRates } from "@/lib/sim/scrimmageRates";
import { Card, Sticker, useHost } from "./bits";

type Ev = ReturnType<typeof useEvent>;

/**
 * Build time: a giant countdown and the latest scrimmage. While this screen is open it runs a
 * scrimmage every 15 minutes of build time, so the room sees who's strong without seeing anyone's settings.
 */
export function BuildView({ ev, headers }: { ev: Ev; headers: Record<string, string> }) {
  const pool = usePool();
  const host = useHost();
  const { data, now } = ev;
  const ends = data?.event.buildEndsAt ?? now;
  const { slot: due, needed, nextAt: next } = data ? scrimmageSlot(data.event, data.scrimmage?.at ?? 0, now) : { slot: 0, needed: false, nextAt: null };
  const tried = useRef(-1);
  const { run, running } = pool;
  const { refresh } = ev;

  useEffect(() => {
    if (!needed || running || tried.current === due) return;
    tried.current = due; // one try per slot, even if it fails (say, fewer than 2 teams have saved)
    runScrimmage(headers, run).then(() => refresh()).catch(() => { /* shown as "no scrimmage yet" */ });
  }, [needed, running, due, headers, run, refresh]);

  const s = data?.scrimmage;
  const rates = s ? scrimmageRates(s.standings, s.games) : [];
  return (
    <div style={{ height: "100%", boxSizing: "border-box", padding: "28px 36px", display: "flex", gap: 32 }}>
      <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
        <Sticker>Build time</Sticker>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 200, lineHeight: 0.95, textShadow: "8px 8px 0 var(--ink)" }}>{clock(ends - now)}</div>
        <div style={{ fontSize: 26, fontWeight: 700 }}>
          {running ? `Scrimmage running... ${pool.done} of ${pool.total} games` : next ? `Next scrimmage in ${clock(next - now)}` : "No more scrimmages before the lock"}
        </div>
        <div style={{ fontSize: 20, opacity: 0.85 }}>Not logged in yet? Go to {host || "this site"} and use your join code.</div>
      </div>
      <Card style={{ width: 430, alignSelf: "center", display: "grid", gap: 8 }}>
        <h2 style={{ fontSize: 26 }}>{s ? `Scrimmage ${s.n}` : "Scrimmages"}</h2>
        {!s && <p style={{ margin: 0, fontSize: 17 }}>Every 15 minutes, every saved bot plays {SCRIMMAGE_GAMES.toLocaleString()} quick games. The first one starts 15 minutes in.</p>}
        {s && <div style={{ fontSize: 14, color: "var(--muted)" }}>Win rate over {s.games.toLocaleString()} games · range = what luck alone could do</div>}
        {s?.standings.slice(0, 9).map((t, i) => {
          const range = rates[i];
          return (
          <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 8px", borderRadius: 10, background: i === 0 ? "#fff3cf" : "transparent" }}>
            <span style={{ width: 22, fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>{i + 1}</span>
            <RobotFace color={t.color} size={28} />
            <span style={{ flexGrow: 1, minWidth: 0, fontWeight: 700, fontSize: 18, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</span>
            <span style={{ display: "grid", justifyItems: "end", lineHeight: 1.1 }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20 }}>{range.winRate}%</span>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>{range.lowest} to {range.highest}%{range.tooCloseToAbove ? " · too close to call" : ""}</span>
            </span>
          </div>
          );
        })}
      </Card>
    </div>
  );
}
