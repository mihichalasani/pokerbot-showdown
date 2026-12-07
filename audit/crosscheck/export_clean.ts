// Plays random-action hands with the app's engine and writes everything needed to replay them elsewhere.
import { writeFileSync } from "node:fs";
import { cardToString, shuffledDeck } from "../../lib/poker/cards";
import { Hand } from "../../lib/poker/hand";
import { normalize } from "../../lib/poker/pots";
import { makeRng } from "../../lib/poker/rng";
import type { Action } from "../../lib/poker/types";

const HANDS = Number(process.argv[2] ?? 20000);
const rng = makeRng("pokerkit-crosscheck");
const out = [];
for (let h = 0; h < HANDS; h++) {
  const n = 2 + rng.int(8);
  const stacks = Array.from({ length: n }, () => (rng.next() < 0.15 ? 0 : rng.next() < 0.4 ? 1 + rng.int(60) : 1 + rng.int(3000)));
  if (stacks.filter((s) => s > 0).length < 2) continue;
  const forcedAllInPossible = process.argv[4] === "clean";
  const funded = stacks.flatMap((s, i) => (s > 0 ? [i] : []));
  const button = funded[rng.int(funded.length)];
  const bb = 2 + rng.int(40);
  const sb = Math.floor(bb / 2);
  const ante = rng.next() < 0.5 ? rng.int(bb) : 0;
  if (forcedAllInPossible && stacks.some((s) => s > 0 && s <= ante + bb)) { shuffledDeck(rng); continue; }
  const hand = new Hand({ stacks, button, sb, bb, ante, deck: shuffledDeck(rng) });
  const actions: { seat: number; kind: string; to: number }[] = [];
  while (!hand.done) {
    const legal = hand.legal();
    const r = rng.next();
    const want: Action =
      r < 0.12 ? { type: "fold" }
      : r < 0.6 ? { type: "call" }
      : r < 0.9 ? { type: "raise", to: legal.minRaiseTo + rng.int(Math.max(1, legal.maxRaiseTo - legal.minRaiseTo + 1)) }
      : { type: "raise", to: legal.maxRaiseTo };
    const seat = hand.toAct;
    const a = normalize(want, legal);
    hand.act(a);
    actions.push({ seat, kind: a.type, to: a.type === "raise" ? a.to : 0 });
  }
  out.push({
    h, order: hand.order, sb, bb, ante,
    stacks: hand.order.map((s) => stacks[s]),
    hole: hand.order.map((s) => hand.hole[s].map(cardToString).join("")),
    board: hand.board.map(cardToString),
    actions,
    end: hand.order.map((s) => hand.stacks[s]),
  });
}
writeFileSync(process.argv[3] ?? "hands.json", JSON.stringify(out));
console.log(`wrote ${out.length} hands`);
