import Link from "next/link";
import { FEATURE_NAMES, LESSONS } from "@/lib/lessons";

/** All 8 lessons with what each unlocks and a check mark when done. */
export function LessonList({ done, current }: { done: number[]; current?: number }) {
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {LESSONS.map((l) => {
        const finished = done.includes(l.n);
        const here = l.n === current;
        return (
          <li key={l.n}>
            <Link
              href={`/learn/${l.n}`} aria-current={here ? "page" : undefined}
              style={{
                display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", border: "2px solid var(--ink)", borderRadius: 14,
                textDecoration: "none", color: "var(--ink)", background: here ? "var(--sun)" : finished ? "#ddf6ea" : "#fff",
                boxShadow: here ? "var(--shadow-sm)" : "none",
              }}
            >
              <span aria-hidden="true" style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 999, border: "2px solid var(--ink)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13, background: finished ? "var(--mint)" : "#fff" }}>
                {finished ? "✓" : l.n}
              </span>
              <span style={{ display: "grid", gap: 2 }}>
                <strong style={{ fontSize: 15 }}>{l.title}</strong>
                <span style={{ fontSize: 12 }} className="muted">
                  {l.minutes} min{l.unlocks.length ? ` · unlocks ${l.unlocks.map((f) => FEATURE_NAMES[f].toLowerCase()).join(", ")}` : ""}
                  {finished ? " · done" : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
