import { PlayingCard } from "@/components/PlayingCard";
import { parseCards } from "@/lib/poker/cards";

// Small building blocks for lesson pages.

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ display: "grid", gap: 10 }}>
      <h2 style={{ fontSize: 22 }}>{title}</h2>
      <div style={{ display: "grid", gap: 10, fontSize: 16, lineHeight: 1.55 }}>{children}</div>
    </section>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: 0 }}>{children}</p>;
}

/** A yellow callout for the one thing to remember. */
export function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ padding: "10px 14px", background: "var(--tint-note)", border: "2px solid var(--ink)", borderRadius: 14, fontSize: 15 }}>
      <strong>Remember: </strong>{children}
    </div>
  );
}

/** "As Kd" as cards. */
export function CardRow({ cards, size = "md", label }: { cards: string; size?: "sm" | "md"; label?: string }) {
  return (
    <span style={{ display: "inline-flex", gap: 4, alignItems: "center", verticalAlign: "middle" }} aria-label={label}>
      {parseCards(cards).map((c) => <PlayingCard key={c} card={c} size={size} />)}
    </span>
  );
}
