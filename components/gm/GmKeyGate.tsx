"use client";

import { useState } from "react";

/** Asks for the GM key. Shown by /gm and /screen until the key checks out. */
export function GmKeyGate({ submit, error }: { submit: (key: string) => Promise<void>; error: string }) {
  const [key, setKey] = useState("");
  const [opening, setOpening] = useState(false);
  async function open(e: React.FormEvent) {
    e.preventDefault();
    setOpening(true);
    await submit(key);
    setOpening(false);
  }
  return (
    <form className="panel" style={{ padding: 24, display: "grid", gap: 10, justifyItems: "start", maxWidth: 520 }} onSubmit={open}>
      <label className="label" htmlFor="gm-key">GM key</label>
      <div style={{ display: "flex", gap: 10 }}>
        <input id="gm-key" className="input" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoFocus />
        <button className="btn btn-primary" disabled={opening || !key}>{opening ? "Opening..." : "Open"}</button>
      </div>
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </form>
  );
}
