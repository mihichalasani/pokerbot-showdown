"use client";

import Link from "next/link";
import { useState } from "react";
import { NavLinks } from "@/components/NavLinks";
import { TopBar } from "@/components/TopBar";
import { LESSON_CONTENT } from "@/content/lessons";
import { api } from "@/lib/client/api";
import { FEATURE_NAMES, LESSONS } from "@/lib/lessons";
import { LessonList } from "./LessonList";

interface Props { n: number; team: { name: string; color: string }; done: number[] }

/** One lesson: short visual sections, then a check. Passing it unlocks the settings it covers. */
export function LessonPage({ n, team, done: initial }: Props) {
  const [done, setDone] = useState(initial);
  const [error, setError] = useState("");
  const lesson = LESSONS[n - 1];
  const { Body, Check } = LESSON_CONTENT[n];
  const finished = done.includes(n);
  const next = LESSONS.find((l) => l.n > n && !done.includes(l.n)) ?? LESSONS.find((l) => !done.includes(l.n) && l.n !== n);

  async function pass() {
    try {
      const r = await api<{ done: number[] }>("/api/progress", { method: "POST", json: { lesson: n } });
      setDone(r.done);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your progress");
    }
  }

  return (
    <main className="page">
      <TopBar team={team}><NavLinks current="learn" done={done.length} /></TopBar>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "flex-start" }}>
        <article className="panel" style={{ flex: "999 1 600px", minWidth: 0, padding: "24px 26px", display: "grid", gap: 20 }}>
          <header style={{ display: "grid", gap: 8 }}>
            <span className="muted" style={{ fontWeight: 700, fontSize: 14 }}>Lesson {n} of {LESSONS.length} · about {lesson.minutes} minutes</span>
            <h1 style={{ fontSize: 36, lineHeight: 1.1 }}>{lesson.title}</h1>
            {lesson.unlocks.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", fontSize: 14 }}>
                <span className="label">Unlocks:</span>
                {lesson.unlocks.map((f) => (
                  <span key={f} style={{ padding: "2px 10px", border: "2px solid var(--ink)", borderRadius: 999, background: finished ? "var(--mint)" : "var(--sun)", fontWeight: 700 }}>
                    {FEATURE_NAMES[f]}{finished ? " ✓" : ""}
                  </span>
                ))}
              </div>
            )}
          </header>
          <Body />
          <section aria-labelledby="check-h" style={{ display: "grid", gap: 12, padding: 18, border: "var(--line)", borderRadius: 18, background: "var(--sky)" }}>
            <h2 id="check-h" style={{ fontSize: 22 }}>Check{finished ? " (done)" : ""}</h2>
            <Check onPass={() => void pass()} />
            {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
          </section>
          {finished && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              {next ? <Link href={`/learn/${next.n}`} className="btn btn-primary" style={{ textDecoration: "none" }}>Next: {next.title}</Link>
                : <strong>All {LESSONS.length} lessons done. Everything is unlocked!</strong>}
              <Link href="/build" className="btn" style={{ textDecoration: "none" }}>Go to your bot</Link>
            </div>
          )}
        </article>
        <aside style={{ flex: "1 1 260px", minWidth: 0 }} aria-label="All lessons">
          <LessonList done={done} current={n} />
        </aside>
      </div>
    </main>
  );
}
