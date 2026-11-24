"use client";

import { useCallback, useEffect, useState } from "react";
import { RobotFace } from "@/components/RobotFace";
import { api } from "@/lib/client/api";
import type { VersionMeta } from "@/lib/server/configs";
import type { Team } from "@/lib/server/teams";
import { AddTeamForm } from "./AddTeamForm";

type Row = Team & { latest: VersionMeta | null };
const KEY_STORAGE = "pbs_gm_key";

const readKey = () => { try { return sessionStorage.getItem(KEY_STORAGE) ?? ""; } catch { return ""; } };
const keepKey = (k: string) => { try { sessionStorage.setItem(KEY_STORAGE, k); } catch { /* private mode: re-enter it */ } };

/** Roster for game masters: add teams, hand out join codes, see who has saved. */
export function GmRoster() {
  const [key, setKey] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [store, setStore] = useState("");
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);

  const fetchTeams = (k: string) => api<{ teams: Row[]; store: string }>("/api/gm/teams", { headers: { "x-gm-key": k } });
  const show = useCallback((data: { teams: Row[]; store: string }, k: string) => {
    setRows(data.teams);
    setStore(data.store);
    setKey(k);
    setError("");
    keepKey(k);
  }, []);

  const load = useCallback(async (k: string) => {
    try {
      show(await fetchTeams(k), k);
    } catch (err) {
      setRows(null);
      setError(err instanceof Error ? err.message : "Couldn't load teams");
    }
  }, [show]);

  useEffect(() => {
    const k = readKey(); // a GM who already opened the page this session skips the key prompt
    if (!k) return;
    let alive = true;
    fetchTeams(k).then((data) => { if (alive) show(data, k); }).catch(() => { /* stale key: show the prompt */ });
    return () => { alive = false; };
  }, [show]);

  async function add(name: string, members: string[]) {
    await api("/api/gm/teams", { method: "POST", headers: { "x-gm-key": key }, json: { name, members } });
    await load(key);
  }
  async function remove(t: Row) {
    if (!confirm(`Remove ${t.name}? Their saved bot goes with them.`)) return;
    await api(`/api/gm/teams?id=${encodeURIComponent(t.id)}`, { method: "DELETE", headers: { "x-gm-key": key } });
    await load(key);
  }

  if (!rows) {
    const open = async (e: React.FormEvent) => {
      e.preventDefault();
      setOpening(true);
      await load(key);
      setOpening(false);
    };
    return (
      <form className="panel" style={{ padding: 24, display: "grid", gap: 10, justifyItems: "start" }} onSubmit={open}>
        <label className="label" htmlFor="gm-key">GM key</label>
        <div style={{ display: "flex", gap: 10 }}>
          <input id="gm-key" className="input" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoFocus />
          <button className="btn btn-primary" disabled={opening || !key}>{opening ? "Opening..." : "Open"}</button>
        </div>
        {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
      </form>
    );
  }

  return (
    <>
      <AddTeamForm onAdd={add} />
      <div className="no-print" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <strong>{rows.length} teams</strong>
        <span className="muted">Store: {store === "redis" ? "Redis (saved across restarts)" : "memory (lost on restart)"}</span>
        <button className="btn btn-small" onClick={() => window.print()}>Print code slips</button>
      </div>
      {rows.length === 0 && (
        <p className="no-print" style={{ margin: 0 }}>No teams yet. Add one above, and it gets a join code to hand out at the door.</p>
      )}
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
    </>
  );
}
