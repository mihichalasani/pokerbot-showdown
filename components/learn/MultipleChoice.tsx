"use client";

import { useState } from "react";

export interface CheckProps {
  onPass: () => void;
}

interface Props extends CheckProps {
  question: React.ReactNode;
  options: React.ReactNode[];
  answer: number;
  explain: React.ReactNode; // shown once they get it right
  hint: React.ReactNode;    // shown after a wrong pick; they can try again
}

/** A lesson's check: pick an answer, get a hint if it's wrong, pass when it's right. */
export function MultipleChoice({ question, options, answer, explain, hint, onPass }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === answer;
  function pick(i: number) {
    setPicked(i);
    if (i === answer) onPass();
  }
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ fontSize: 17, fontWeight: 600 }}>{question}</div>
      <div role="group" aria-label="Answers" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {options.map((o, i) => (
          <button
            key={i} type="button" className="btn" aria-pressed={picked === i} onClick={() => pick(i)} disabled={right}
            style={{ background: picked === i ? (right ? "var(--mint)" : "var(--tint-bad)") : "var(--paper)", color: picked === i && right ? "var(--ink)" : "var(--text)", boxShadow: picked === i ? "var(--shadow-sm)" : "none", opacity: right && picked !== i ? 0.5 : 1 }}
          >
            {o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p role="status" style={{ margin: 0, padding: "10px 14px", border: "2px solid var(--ink)", borderRadius: 14, background: right ? "var(--tint-good)" : "var(--tint-bad)" }}>
          <strong>{right ? "Right! " : "Not quite. "}</strong>{right ? explain : hint}
        </p>
      )}
    </div>
  );
}
