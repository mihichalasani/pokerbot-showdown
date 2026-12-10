import Link from "next/link";
import { lessonsFor } from "@/lib/lessons";

/** Every lesson with the settings each explains and a check mark when done. */
export function LessonList({ done, current, v2 }: { done: number[]; current?: number; v2: boolean }) {
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {lessonsFor(v2).map((l) => {
        const finished = done.includes(l.n);
        const here = l.n === current;
        return (
          <li key={l.n}>
            <Link
              href={`/learn/${l.n}`} aria-current={here ? "page" : undefined}
              style={{
                display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 10px", border: "2px solid var(--ink)", borderRadius: 14,
                textDecoration: "none", color: here ? "var(--ink)" : "var(--text)", background: here ? "var(--sun)" : finished ? "var(--tint-good)" : "var(--paper)",
                boxShadow: here ? "var(--shadow-sm)" : "none",
              }}
            >
              <span aria-hidden="true" style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 999, border: "2px solid var(--ink)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 13, background: finished ? "var(--mint)" : "var(--paper)" }}>
                {finished ? "✓" : l.n}
              </span>
              <span style={{ display: "grid", gap: 2 }}>
                <strong style={{ fontSize: 15 }}>{l.title}</strong>
                <span style={{ fontSize: 12 }} className="muted">
                  {l.minutes} min{l.covers.length ? ` · ${l.covers.join(", ").toLowerCase()}` : ""}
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
