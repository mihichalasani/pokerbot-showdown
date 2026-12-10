"use client";

import { useState } from "react";
import { PlayingCard } from "@/components/PlayingCard";
import { type Choice, groupOf } from "@/lib/bot/groups";
import { handLabel } from "@/lib/bot/hands";
import { type Ranges, SEAT_GROUPS } from "@/lib/bot/ranges";
import { type Card, parseCards } from "@/lib/poker/cards";
import { choiceOf, SEAT_NAMES } from "./choices";

// The first hand is fixed so the server and browser render the same thing. K-J shows the point
// of seats with the starter bot: a raise from late, a fold from early.
const FIRST = parseCards("Ks Jh") as [Card, Card];

function dealTwo(): [Card, Card] {
  const a = Math.floor(Math.random() * 52);
  const b = (a + 1 + Math.floor(Math.random() * 51)) % 52;
  return [a, b];
}

/** Deal a random hand and show what the bot does with it from each seat. */
export function DealTester({ ranges }: { ranges: Ranges }) {
  const [hole, setHole] = useState(FIRST);
  const label = handLabel(hole);
  const group = groupOf(label);
  return (
    <div style={{ display: "grid", gap: 10, padding: "10px 12px", border: "2px solid var(--ink)", borderRadius: 14, background: "var(--paper)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", gap: 4 }}>{hole.map((c) => <PlayingCard key={c} card={c} size="md" />)}</div>
        <div style={{ flex: "1 1 140px", minWidth: 0, lineHeight: 1.3 }}>
          <div className="muted" style={{ fontSize: 13 }}>Your bot is dealt</div>
          <strong style={{ fontSize: 16 }}>{group.name}</strong>
        </div>
        <button type="button" className="btn btn-small" onClick={() => setHole(dealTwo())}>Deal another hand</button>
      </div>
      <div>
        <div className="label" style={{ marginBottom: 6 }}>What your bot does with it:</div>
        <ul aria-live="polite" style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 6 }}>
          {SEAT_GROUPS.map((seat) => {
            const c = choiceOf((ranges[seat][label] ?? "fold") as Choice);
            return (
              <li key={seat} style={{ padding: "4px 8px", border: "2px solid var(--ink)", borderRadius: 10, background: c.color, color: c.text, fontSize: 14 }}>
                <span style={{ fontWeight: 500 }}>{SEAT_NAMES[seat]}:</span> <strong>{c.label}</strong>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
