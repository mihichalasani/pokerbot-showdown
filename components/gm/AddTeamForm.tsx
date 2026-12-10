"use client";

import { useState } from "react";

/** Team name plus two member names (a third for an odd headcount). */
export function AddTeamForm({ onAdd }: { onAdd: (name: string, members: string[]) => Promise<boolean> }) {
  const [name, setName] = useState("");
  const [members, setMembers] = useState(["", "", ""]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!(await onAdd(name, members.filter((m) => m.trim())))) return;
      setName("");
      setMembers(["", "", ""]);
    } finally {
      setBusy(false);
    }
  }

  const setMember = (i: number, v: string) => setMembers((ms) => ms.map((m, j) => (j === i ? v : m)));
  return (
    <form onSubmit={submit} className="panel no-print" style={{ padding: 20, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end" }}>
      <div style={{ display: "grid", gap: 4 }}>
        <label className="label" htmlFor="team-name">Team name</label>
        <input id="team-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
      </div>
      {members.map((m, i) => (
        <div key={i} style={{ display: "grid", gap: 4 }}>
          <label className="label" htmlFor={`member-${i}`}>Member {i + 1}{i === 2 ? " (optional)" : ""}</label>
          <input id={`member-${i}`} className="input" value={m} onChange={(e) => setMember(i, e.target.value)} maxLength={40} style={{ width: 150 }} />
        </div>
      ))}
      <button className="btn btn-primary" disabled={busy || !name.trim()}>{busy ? "Adding..." : "Add team"}</button>
    </form>
  );
}
