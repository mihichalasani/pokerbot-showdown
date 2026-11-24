"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/api";

const CODE_LENGTH = 6;

/** Join code login. The code is on the slip each team gets at the door. */
export function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<React.ReactNode>("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.trim().replace(/[^A-Z0-9]/g, "");
    // Say why instead of silently ignoring a short code (people try the GM key here).
    if (clean === "GM") return setError(<>That&apos;s the game master key. It goes on the <Link href="/gm">game master page</Link>.</>);
    if (clean.length !== CODE_LENGTH) return setError(`Join codes are ${CODE_LENGTH} letters and numbers, like K7PX2M. Check your slip.`);
    setBusy(true);
    setError("");
    try {
      await api("/api/login", { method: "POST", json: { code: clean } });
      router.push("/"); // the home page sends the team to the lessons or its bot
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't log in");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 10, justifyItems: "start" }}>
      <label className="label" htmlFor="code">Your team&apos;s join code</label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <input
          id="code" className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={8} placeholder="ABC123"
          style={{ width: 170, fontSize: 22, fontWeight: 700, letterSpacing: "0.12em" }}
          aria-describedby={error ? "code-error" : undefined}
        />
        <button className="btn btn-primary" disabled={busy || !code.trim()}>{busy ? "Joining..." : "Join"}</button>
      </div>
      {error && <p id="code-error" role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
    </form>
  );
}
