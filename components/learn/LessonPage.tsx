"use client";

import Link from "next/link";
import { useState } from "react";
import { NavLinks } from "@/components/NavLinks";
import { TopBar } from "@/components/TopBar";
import { LESSON_CONTENT } from "@/content/lessons";
import { api } from "@/lib/client/api";
import { lessonsFor } from "@/lib/lessons";
import type { Look } from "@/lib/snackLook";
import { LessonList } from "./LessonList";

/** `snack` is set with v2 on (null until the team picks) and puts the page in the arcade look. */
interface Props { n: number; team: { name: string; color: string }; done: number[]; v2: boolean; snack?: Look | null }

/** One lesson: short visual sections, then a check. Lessons are optional; finishing one just gets a check mark. */
export function LessonPage({ n, team, done: initial, v2, snack }: Props) {
  const lessons = lessonsFor(v2);
  const [done, setDone] = useState(initial);
  const [error, setError] = useState("");
  const lesson = lessons[n - 1];
  const { Body, Check } = LESSON_CONTENT[lesson.id];
  const finished = done.includes(n);
  const next = lessons.find((l) => l.n > n && !done.includes(l.n)) ?? lessons.find((l) => !done.includes(l.n) && l.n !== n);

  async function pass() {
    try {
      const r = await api<{ done: number[] }>("/api/progress", { method: "POST", json: { lesson: n } });
      setDone(r.done);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your progress");
    }
  }

  return (
    <div className={snack === undefined ? undefined : "arcade"}>
    <main className="page">
      <TopBar team={team} snack={snack}><NavLinks current="learn" done={done.length} v2={v2} /></TopBar>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 22, alignItems: "flex-start" }}>
        <article className="panel" style={{ flex: "999 1 600px", minWidth: 0, padding: "24px 26px", display: "grid", gap: 20 }}>
          <header style={{ display: "grid", gap: 8 }}>
            <span className="muted" style={{ fontWeight: 700, fontSize: 14 }}>Lesson {n} of {lessons.length} · about {lesson.minutes} minutes</span>
            <h1 style={{ fontSize: 36, lineHeight: 1.1 }}>{lesson.title}</h1>
            {lesson.covers.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", fontSize: 14 }}>
                <span className="label">Explains:</span>
                {lesson.covers.map((c) => (
                  <span key={c} style={{ padding: "2px 10px", border: "2px solid var(--ink)", borderRadius: 999, background: "var(--sun)", color: "var(--ink)", fontWeight: 700 }}>{c}</span>
                ))}
              </div>
            )}
          </header>
          <Body v2={v2} />
          <section aria-labelledby="check-h" style={{ display: "grid", gap: 12, padding: 18, border: "var(--line)", borderRadius: 18, background: "var(--sky)" }}>
            <h2 id="check-h" style={{ fontSize: 22 }}>Check{finished ? " (done)" : ""}</h2>
            <Check onPass={() => void pass()} v2={v2} />
            {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
          </section>
          {finished && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              {next ? <Link href={`/learn/${next.n}`} className="btn btn-primary" style={{ textDecoration: "none" }}>Next: {next.title}</Link>
                : <strong>All {lessons.length} lessons done. Nice work!</strong>}
              <Link href="/build" className="btn" style={{ textDecoration: "none" }}>Go to your bot</Link>
            </div>
          )}
        </article>
        <aside style={{ flex: "1 1 260px", minWidth: 0 }} aria-label="All lessons">
          <LessonList done={done} current={n} v2={v2} />
        </aside>
      </div>
    </main>
    </div>
  );
}
