import { CardRow } from "./bits";

const RANKS: [name: string, cards: string, note: string][] = [
  ["Straight flush", "9s 8s 7s 6s 5s", "five in a row, one suit"],
  ["Four of a kind", "Qh Qd Qs Qc 3h", ""],
  ["Full house", "Ts Td Th 4c 4s", "three of a kind plus a pair"],
  ["Flush", "Ad Jd 8d 6d 2d", "five of one suit"],
  ["Straight", "8c 7d 6h 5s 4c", "five in a row (A-2-3-4-5 counts)"],
  ["Three of a kind", "7s 7h 7d Kc 2h", ""],
  ["Two pair", "Jc Jd 5h 5s Ac", ""],
  ["Pair", "As Ad 9c 6h 3d", ""],
  ["High card", "Ks Jd 8c 5h 2s", "nothing matches: highest card counts"],
];

/** The nine hand types, best first. */
export function HandRankings() {
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
      {RANKS.map(([name, cards, note], i) => (
        <li key={name} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}>
          <strong style={{ width: 22 }}>{i + 1}</strong>
          <span style={{ width: 140, fontWeight: 700 }}>{name}</span>
          <CardRow cards={cards} size="sm" />
          {note && <span className="muted" style={{ fontSize: 14 }}>{note}</span>}
        </li>
      ))}
    </ol>
  );
}
