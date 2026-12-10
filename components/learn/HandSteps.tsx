import { CardRow } from "./bits";

const STEPS: { title: string; text: string; cards?: string }[] = [
  { title: "Blinds", text: "Two bots put in forced bets, the small and big blind, so every pot is worth fighting for." },
  { title: "Your 2 cards", text: "Each bot gets two private cards. First round of betting.", cards: "Ah Kh" },
  { title: "The flop", text: "Three shared cards anyone can use. Betting.", cards: "Qh 7c 2h" },
  { title: "The turn", text: "One more shared card. Betting.", cards: "Jh" },
  { title: "The river", text: "The last shared card. Last betting round.", cards: "4s" },
  { title: "Showdown", text: "Bots still in show cards. The best 5 cards from your 2 plus the 5 shared ones win the pot." },
];

/** One hand from blinds to showdown, as numbered steps. */
export function HandSteps() {
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
      {STEPS.map((s, i) => (
        <li key={s.title} style={{ padding: 12, border: "2px solid var(--ink)", borderRadius: 14, background: i % 2 ? "var(--paper)" : "var(--sky)", display: "grid", gap: 6, alignContent: "start" }}>
          <strong>{i + 1}. {s.title}</strong>
          {s.cards && <CardRow cards={s.cards} size="sm" />}
          <span style={{ fontSize: 14 }}>{s.text}</span>
        </li>
      ))}
    </ol>
  );
}
