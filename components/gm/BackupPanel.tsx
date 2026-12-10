"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/client/api";
import type { useEvent } from "@/lib/client/useEvent";

type Props = { ev: ReturnType<typeof useEvent>; headers: Record<string, string>; onImported: () => void };
const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Download every team and bot, and import them on the backup laptop if the live site fails. */
export function BackupPanel({ ev, headers, onImported }: Props) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function download() {
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/gm/backup", { headers });
      if (!response.ok) throw new Error("The download failed. Try again.");
      const name = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "pokerbot-backup.json";
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await response.blob());
      link.download = name;
      link.click();
      URL.revokeObjectURL(link.href);
      setMessage(`Saved ${name}. Keep it on the backup laptop.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The download failed. Try again.");
    }
  }

  async function restore(file: File) {
    setError(""); setMessage("");
    let backup: { teams?: unknown[]; exportedAt?: number };
    try {
      backup = JSON.parse(await file.text());
    } catch {
      setError("That file isn't a backup.");
      return;
    }
    const teams = Array.isArray(backup.teams) ? backup.teams.length : 0;
    const made = Number.isFinite(backup.exportedAt) ? ` made at ${time(backup.exportedAt!)}` : "";
    let here: { teams: unknown[]; store: string };
    try {
      here = await api("/api/gm/teams", { headers });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check this server's teams.");
      return;
    }
    // Redis means the live site; the backup laptop runs on the memory store (Jerome, Dec 10).
    const replace = here.store === "redis"
      ? `This is the live site. Replace its ${here.teams.length} teams`
      : `Replace the ${here.teams.length} teams on this laptop`;
    if (!confirm(`${replace} with the ${teams} teams in this backup${made}? The final and scrimmage are cleared too.`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/gm/backup", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(backup) });
      const result = (await response.json()) as { error?: string; teams?: number };
      if (!response.ok) throw new Error(result.error ?? "The import failed.");
      setMessage(`Imported ${result.teams} teams. They log in with the same join codes.`);
      await ev.refresh();
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="backup-h" style={{ padding: 20, display: "grid", gap: 12, alignContent: "start" }}>
      <h2 id="backup-h" style={{ fontSize: 22 }}>Backup</h2>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        One file with every team, join code, saved bot and the event clock. If the live site goes down, import it on the backup laptop and carry on.
      </p>
      <button type="button" className="btn btn-primary" onClick={() => void download()}>Download all bots</button>
      <button type="button" className="btn" onClick={() => fileInput.current?.click()} disabled={busy}>{busy ? "Importing..." : "Import bots"}</button>
      <input
        ref={fileInput} type="file" accept="application/json,.json" hidden aria-label="Backup file"
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void restore(file); }}
      />
      {message && <p role="status" style={{ margin: 0 }}>{message}</p>}
      {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
