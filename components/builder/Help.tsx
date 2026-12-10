"use client";

import Link from "next/link";
import { SETTING_HELP, type HelpTopic } from "@/content/settings";

/** The round "?" next to a setting. The parent owns open/closed and renders HelpPanel below. */
export function HelpButton({ topic, open, onClick, controls }: { topic: HelpTopic; open: boolean; onClick: () => void; controls: string }) {
  return (
    <button
      type="button" onClick={onClick} aria-expanded={open} aria-controls={controls}
      aria-label={`What is ${SETTING_HELP[topic].title.toLowerCase()}?`}
      style={{
        width: 26, height: 26, padding: 0, flexShrink: 0, border: "2px solid var(--ink)", borderRadius: 999,
        background: open ? "var(--ink)" : "var(--sun)", color: open ? "var(--sun)" : "var(--ink)",
        font: "800 13px var(--font-body), sans-serif", cursor: "pointer",
      }}
    >
      ?
    </button>
  );
}

export function HelpPanel({ topic, id }: { topic: HelpTopic; id: string }) {
  const h = SETTING_HELP[topic];
  return (
    <div id={id} style={{ padding: "12px 14px", background: "var(--tint-note)", border: "2px solid var(--ink)", borderRadius: 14, display: "grid", gap: 6, fontSize: 14 }}>
      <p style={{ margin: 0 }}>{h.what}</p>
      <p style={{ margin: 0 }}><strong>Tradeoff:</strong> {h.tradeoff}</p>
      <p style={{ margin: 0 }}><strong>Example:</strong> {h.example}</p>
      <p style={{ margin: 0 }}><Link href={`/learn/${h.lesson}`}>Lesson {h.lesson}</Link> explains this in more depth.</p>
    </div>
  );
}
