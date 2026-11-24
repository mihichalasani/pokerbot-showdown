import { test } from "node:test";
import assert from "node:assert/strict";
import { shuffledDeck } from "../lib/poker/cards";
import { Hand } from "../lib/poker/hand";
import { normalize } from "../lib/poker/pots";
import { makeRng } from "../lib/poker/rng";
import type { Action } from "../lib/poker/types";

const HANDS = 20_000;

test(`${HANDS} random hands: chips conserved, every action legal, every hand ends`, () => {
  const rng = makeRng("fuzz");
  let showdowns = 0;
  let sidePots = 0;
  for (let h = 0; h < HANDS; h++) {
    const n = 2 + rng.int(8);
    // Mix deep and very short stacks (and empty seats) so all-ins and side pots happen a lot.
    const stacks = Array.from({ length: n }, () => (rng.next() < 0.15 ? 0 : rng.next() < 0.4 ? 1 + rng.int(60) : 1 + rng.int(3000)));
    if (stacks.filter((s) => s > 0).length < 2) continue;
    const funded = stacks.flatMap((s, i) => (s > 0 ? [i] : []));
    const button = funded[rng.int(funded.length)];
    const bb = 2 + rng.int(40);
    const ante = rng.next() < 0.5 ? rng.int(bb) : 0; // antes half the time, sometimes bigger than short stacks
    const hand = new Hand({ stacks, button, sb: Math.floor(bb / 2), bb, ante, deck: shuffledDeck(rng) });
    const start = stacks.reduce((a, b) => a + b, 0);

    let steps = 0;
    while (!hand.done) {
      assert.ok(++steps < 500, `hand ${h} did not end`);
      const legal = hand.legal();
      if (legal.canRaise) assert.ok(legal.minRaiseTo <= legal.maxRaiseTo, `hand ${h}: min > max`);
      const r = rng.next();
      const want: Action =
        r < 0.12 ? { type: "fold" }
        : r < 0.6 ? { type: "call" }
        : r < 0.9 ? { type: "raise", to: legal.minRaiseTo + rng.int(Math.max(1, legal.maxRaiseTo - legal.minRaiseTo + 1)) }
        : { type: "raise", to: legal.maxRaiseTo };
      hand.act(normalize(want, legal)); // throws if normalize ever produced something illegal
    }

    const end = hand.stacks.reduce((a, b) => a + b, 0);
    assert.equal(end, start, `hand ${h}: chips ${start} -> ${end}`);
    assert.ok(hand.stacks.every((s) => s >= 0), `hand ${h}: negative stack`);
    const won = hand.events.reduce((a, e) => a + (e.t === "win" ? e.amount : 0), 0);
    assert.equal(won, hand.pot, `hand ${h}: awarded ${won} of a ${hand.pot} pot`);
    if (hand.events.some((e) => e.t === "show")) {
      showdowns++;
      assert.equal(hand.board.length, 5, `hand ${h}: showdown before the river`);
    }
    if (new Set(hand.total.filter((t) => t > 0)).size > 2) sidePots++;
  }
  // Make sure the fuzzer actually reached the interesting paths.
  assert.ok(showdowns > HANDS / 10, `only ${showdowns} showdowns`);
  assert.ok(sidePots > HANDS / 20, `only ${sidePots} hands with side pots`);
});
