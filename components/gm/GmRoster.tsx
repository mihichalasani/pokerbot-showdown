"use client";

import { useCallback, useEffect, useState } from "react";
import { RobotFace } from "@/components/RobotFace";
import { api } from "@/lib/client/api";
import type { VersionMeta } from "@/lib/server/configs";
import type { Team } from "@/lib/server/teams";
import { AddTeamForm } from "./AddTeamForm";

type Row = Team & { latest: VersionMeta | null };
type Data = { teams: Row[]; store: string };
/** A real table seats 9-10; past that the featured table gets crowded (see docs/PLAN.md, team count). */
const TABLE_SEATS = 10;

/** Roster for game masters: add teams, hand out join codes, see who has saved. */
export function GmRoster({ headers }: { headers: Record<string, string> }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await api<Data>("/api/gm/teams", { headers }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load teams");
    }
  }, [headers]);

  useEffect(() => {
    let alive = true;
    api<Data>("/api/gm/teams", { headers }).then((d) => { if (alive) setData(d); }).catch(() => { /* shown on next action */ });
    return () => { alive = false; };
  }, [headers]);

  /** True once added; a refused name (already taken) shows its reason and keeps the form filled in. */
  async function add(name: string, members: string[]): Promise<boolean> {
    try {
      await api("/api/gm/teams", { method: "POST", headers, json: { name, members } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add the team");
      return false;
    }
    setError("");
    await load();
    return true;
  }
  async function remove(t: Row) {
    if (!confirm(`Remove ${t.name}? Their saved bot goes with them.`)) return;
    await api(`/api/gm/teams?id=${encodeURIComponent(t.id)}`, { method: "DELETE", headers });
    await load();
  }

  const rows = data?.teams ?? [];
  return (
    <section aria-labelledby="roster-h" style={{ display: "grid", gap: 16 }}>
      <h2 id="roster-h" className="no-print" style={{ fontSize: 22 }}>Teams</h2>
      <AddTeamForm onAdd={add} />
      <div className="no-print" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <strong>{rows.length} teams</strong>
        <span className="muted">Store: {data?.store === "redis" ? "Redis (saved across restarts)" : "memory (lost on restart)"}</span>
        <button className="btn btn-small" onClick={() => window.print()}>Print code slips</button>
      </div>
      {rows.length > TABLE_SEATS && (
        <p className="no-print error" style={{ margin: 0 }}>More than {TABLE_SEATS} teams: the final still works, but the featured table gets crowded.</p>
      )}
      {rows.length === 0 && <p className="no-print" style={{ margin: 0 }}>No teams yet. Add one above, and it gets a join code to hand out at the door.</p>}
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {rows.map((t) => (
          <div key={t.id} className="panel" style={{ padding: 16, display: "grid", gap: 8, breakInside: "avoid" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <RobotFace color={t.color} size={36} />
              <strong style={{ fontSize: 18 }}>{t.name}</strong>
            </div>
            <div className="muted" style={{ fontSize: 14 }}>{t.members.join(", ") || "No members listed"}</div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, letterSpacing: "0.14em" }}>{t.code}</div>
            <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14 }}>
              <span>{t.latest ? `Saved v${t.latest.v}` : "Nothing saved yet"}</span>
              <button className="btn btn-small" onClick={() => void remove(t)} aria-label={`Remove ${t.name}`}>Remove</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
