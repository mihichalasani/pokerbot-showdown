import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCards } from "../lib/poker/cards";
import { evaluate, handName } from "../lib/poker/evaluate";
import { handStrength } from "../lib/poker/strength";
import { makeRng } from "../lib/poker/rng";

const ev = (s: string) => evaluate(parseCards(s));

test("names every category", () => {
  const cases: [string, string][] = [
    ["As Ks Qs Js Ts 2d 3c", "Straight flush"],
    ["9h 9d 9s 9c Kd 2c 3h", "Four of a kind"],
    ["9h 9d 9s Kc Kd 2c 3h", "Full house"],
    ["2h 7h 9h Jh Kh Ad Ac", "Flush"],
    ["5d 6c 7h 8s 9d Kc Kh", "Straight"],
    ["Ad 2c 3h 4s 5d Kc Qh", "Straight"],
    ["9h 9d 9s Kc 2d 4c 7h", "Three of a kind"],
    ["9h 9d Ks Kc 2d 4c 7h", "Two pair"],
    ["9h 9d As Kc 2d 4c 7h", "Pair"],
    ["9h Jd As Kc 2d 4c 7h", "High card"],
  ];
  for (const [cards, name] of cases) assert.equal(handName(ev(cards)), name, cards);
});

test("orders categories", () => {
  const ladder = [
    "9h Jd As Kc 2d 4c 7h", "9h 9d As Kc 2d 4c 7h", "9h 9d Ks Kc 2d 4c 7h",
    "9h 9d 9s Kc 2d 4c 7h", "5d 6c 7h 8s 9d Kc Kh", "2h 7h 9h Jh Kh Ad Ac",
    "9h 9d 9s Kc Kd 2c 3h", "9h 9d 9s 9c Kd 2c 3h", "As Ks Qs Js Ts 2d 3c",
  ].map(ev);
  for (let i = 1; i < ladder.length; i++) assert.ok(ladder[i] > ladder[i - 1], `rung ${i}`);
});

test("wheel is the lowest straight, steel wheel the lowest straight flush", () => {
  assert.ok(ev("Ad 2c 3h 4s 5d") < ev("2d 3c 4h 5s 6d"));
  assert.ok(ev("Ah 2h 3h 4h 5h") < ev("2h 3h 4h 5h 6h"));
  assert.ok(ev("Ah 2h 3h 4h 5h") > ev("9s 9d 9c 9h 2d"));
});

test("kickers decide within a category", () => {
  assert.ok(ev("As Ad Kc 7h 2d") > ev("Ah Ac Qc 7d 2s"), "pair kicker");
  assert.ok(ev("Ks Kd 5c 5h Ad") > ev("Kh Kc 5s 5d Qd"), "two pair kicker");
  assert.ok(ev("2h 7h 9h Jh Ah") > ev("3s 7s 9s Js Ks"), "flush high card");
  assert.equal(ev("As Kd Qc Jh 9d 3c 2h"), ev("Ah Kc Qd Js 9s 4c 2d"), "only the best five count");
});

test("three pairs: best two plus the best kicker", () => {
  // Pairs K, 7, 4 plus a 3: plays K K 7 7 with a 4 kicker.
  assert.equal(ev("Ks Kd 7c 7h 4d 4c 3h"), ev("Kh Kc 7s 7d 4h 2c 2d"));
  assert.ok(ev("Ks Kd 7c 7h 4d 4c 3h") > ev("Kh Kc 7s 7d 3s 2c 2d"));
});

test("two trips make a full house with the higher trips", () => {
  assert.ok(ev("Ks Kd Kc 7h 7d 7c 2h") > ev("Qs Qd Qc Ah Ad 3c 2h"));
});

test("hand strength is sensible and reproducible", () => {
  const aces = parseCards("As Ah");
  const s1 = handStrength(aces, parseCards("Kd 7c 2h"), makeRng("t"));
  const s2 = handStrength(aces, parseCards("Kd 7c 2h"), makeRng("t"));
  assert.equal(s1, s2);
  assert.ok(s1 > 0.85, `aces on a dry flop: ${s1}`);
  // Seven-deuce plays the board here, so it ties (half credit) every opponent who also plays the board.
  const air = handStrength(parseCards("7d 2c"), parseCards("As Kh Qd Jc 9s"), makeRng("t"));
  assert.ok(air < 0.2, `seven-deuce on a broadway river: ${air}`);
  const pair = handStrength(parseCards("Jd 2c"), parseCards("As Kh Qd Jc 4s"), makeRng("t"));
  assert.ok(air < pair && pair < 0.9, `pair of jacks: ${pair}`);
  const nuts = handStrength(parseCards("Th 8s"), parseCards("As Kh Qd Jc 3s"), makeRng("t"));
  // Any opponent holding a ten splits the nut straight, so it lands near 94%, not 100%.
  assert.ok(nuts > 0.9, `river straight: ${nuts}`);
});
