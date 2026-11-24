import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_ANTES, withAntes } from "../lib/poker/blinds";
import { runTournament, type Entrant } from "../lib/poker/tournament";
import type { Bot } from "../lib/poker/types";

const randomBot: Bot = (v, ctx) => {
  const r = ctx.rng.next();
  if (r < 0.15) return { action: { type: "fold" } };
  if (r < 0.75) return { action: { type: "call" } };
  return { action: { type: "raise", to: v.legal.minRaiseTo + ctx.rng.int(v.legal.maxRaiseTo - v.legal.minRaiseTo + 1) } };
};
const brokenBot: Bot = () => { throw new Error("boom"); };

const field = (k: number): Entrant[] => Array.from({ length: k }, (_, i) => ({ name: `bot${i}`, bot: randomBot }));

test("places are 1..n and the winner never busted", () => {
  for (const k of [2, 3, 6, 9]) {
    const r = runTournament(field(k), { seed: `t${k}` });
    assert.deepEqual([...r.places].sort((a, b) => a - b), Array.from({ length: k }, (_, i) => i + 1));
    const winner = r.places.indexOf(1);
    assert.equal(r.bustHand[winner], -1);
  }
});

test("same seed, same tournament", () => {
  const a = runTournament(field(6), { seed: "same", record: true });
  const b = runTournament(field(6), { seed: "same", record: true });
  assert.deepEqual(a.places, b.places);
  assert.equal(a.hands, b.hands);
  assert.deepEqual(a.logs[a.logs.length - 1].events, b.logs[b.logs.length - 1].events);
});

test("chips are conserved across every hand", () => {
  const r = runTournament(field(8), { seed: "chips", record: true, startingStack: 1000 });
  for (const log of r.logs) assert.equal(log.stacks.reduce((x, y) => x + y, 0), 8000, `hand ${log.handNo}`);
});

test("tournaments with antes conserve chips and finish", () => {
  const r = runTournament(field(8), { seed: "antes", record: true, startingStack: 1000, schedule: withAntes(NO_ANTES, 0, 0.2) });
  assert.ok(r.logs.every((l) => l.ante > 0));
  for (const log of r.logs) assert.equal(log.stacks.reduce((x, y) => x + y, 0), 8000, `hand ${log.handNo}`);
  assert.deepEqual([...r.places].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("a bot that throws just folds, the game goes on", () => {
  const entrants = [...field(3), { name: "broken", bot: brokenBot }];
  const r = runTournament(entrants, { seed: "broken" });
  assert.equal(r.places.length, 4);
});

test("max hands cap ranks survivors by stack", () => {
  const passive: Bot = (v) => ({ action: v.legal.canCheck ? { type: "check" } : { type: "fold" } });
  const r = runTournament(Array.from({ length: 4 }, (_, i) => ({ name: `p${i}`, bot: passive })), { seed: "cap", maxHands: 5 });
  assert.equal(r.hands, 5);
  assert.deepEqual([...r.places].sort(), [1, 2, 3, 4]);
});
