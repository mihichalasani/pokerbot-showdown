import { test } from "node:test";
import assert from "node:assert/strict";
import { chips, newHand, play } from "./helpers";

test("blinds post and the button acts first 3-handed", () => {
  const h = newHand([1000, 1000, 1000], 0);
  assert.deepEqual(h.stacks, [1000, 990, 980]);
  assert.equal(h.toAct, 0);
  assert.equal(h.legal().toCall, 20);
});

test("heads-up: button posts the small blind, acts first preflop and last after", () => {
  const h = newHand([1000, 1000], 1);
  assert.deepEqual(h.stacks, [980, 990]);
  play(h, [1, "c"], [0, "x"]);
  assert.equal(h.street, "flop");
  assert.equal(h.toAct, 0);
});

test("everyone folds to the big blind", () => {
  const h = newHand([1000, 1000, 1000], 0);
  play(h, [0, "f"], [1, "f"]);
  assert.ok(h.done);
  assert.deepEqual(h.stacks, [1000, 990, 1010]);
});

test("big blind gets the option, then the flop goes to the first seat left of the button", () => {
  const h = newHand([1000, 1000, 1000], 0);
  play(h, [0, "c"], [1, "c"]);
  assert.equal(h.toAct, 2);
  assert.ok(h.legal().canCheck);
  play(h, [2, "x"]);
  assert.equal(h.street, "flop");
  assert.equal(h.toAct, 1);
});

test("min raise is the last raise size", () => {
  const h = newHand([1000, 1000, 1000], 0);
  play(h, [0, 60]); // raise of 40
  assert.equal(h.legal().minRaiseTo, 100);
  assert.throws(() => h.act({ type: "raise", to: 90 }));
  play(h, [1, 150]); // raise of 90
  assert.equal(h.legal().minRaiseTo, 240);
});

test("a short all-in does not reopen betting for players who already acted", () => {
  // Seats: 0 button, 1 sb, 2 bb, 3 utg with 130 chips.
  const h = newHand([1000, 1000, 1000, 130], 0);
  play(h, [3, "c"], [0, 100], [1, "f"], [2, "f"]);
  play(h, [3, 130]); // all-in, only 30 more than the 100 bet: not a full raise
  assert.equal(h.toAct, 0);
  const legal = h.legal();
  assert.equal(legal.canRaise, false);
  assert.equal(legal.toCall, 30);
});

test("short all-ins that add up to a full raise do reopen betting", () => {
  // 0 button, 1 sb, 2 bb, 3 utg (170), 4 hj (230). Everyone limps, so 3 and 4 see the flop with 150 and 210.
  const h = newHand([1000, 1000, 1000, 170, 230], 0);
  play(h, [3, "c"], [4, "c"], [0, "c"], [1, "c"], [2, "x"]);
  assert.equal(h.street, "flop");
  // Seat 1 bets 100. Two short all-ins follow: +50 (to 150) and +60 (to 210), together 110 >= 100.
  play(h, [1, 100], [2, "f"], [3, 150], [4, 210], [0, "c"]);
  assert.equal(h.toAct, 1);
  assert.equal(h.legal().canRaise, true);
  assert.equal(h.legal().minRaiseTo, 310);
});

test("a single short all-in leaves the original bettor call-or-fold only", () => {
  const h = newHand([1000, 1000, 1000, 170, 230], 0);
  play(h, [3, "c"], [4, "c"], [0, "c"], [1, "c"], [2, "x"]);
  play(h, [1, 100], [2, "f"], [3, 150], [4, "f"], [0, "c"]);
  assert.equal(h.toAct, 1);
  assert.equal(h.legal().canRaise, false);
});

test("side pots: three all-ins with different stacks", () => {
  // 0 button (500, QQ), 1 sb (100, AA), 2 bb (300, KK). Board helps nobody.
  const h = newHand([500, 100, 300], 0, { 0: "Qh Qd", 1: "As Ad", 2: "Ks Kd" }, "2c 7d 9h Js 4c");
  play(h, [0, 500], [1, "c"], [2, "c"]);
  assert.ok(h.done);
  // Main pot 300 to AA, side pot 400 to KK, the uncalled 200 goes back to QQ.
  assert.deepEqual(h.stacks, [200, 300, 400]);
  assert.equal(chips(h), 900);
});

test("split pot gives the odd chip to the first winner left of the button", () => {
  const h = newHand([1000, 1000, 1000], 0, { 0: "2c 3d", 1: "Kh Kd", 2: "2d 3c" }, "5c 6d 7h 8s 9c", 5, 10);
  play(h, [0, "c"], [1, "f"], [2, "x"]);
  play(h, [2, "x"], [0, "x"], [2, "x"], [0, "x"], [2, "x"], [0, "x"]);
  assert.ok(h.done);
  // Pot is 25: both play the board straight. Seat 2 is left of the button among the winners.
  assert.deepEqual(h.stacks, [1002, 995, 1003]);
});

test("a bet everyone folds to wins without a showdown", () => {
  const h = newHand([1000, 1000, 1000], 0);
  play(h, [0, "c"], [1, "c"], [2, "x"]);
  play(h, [1, 40], [2, "f"], [0, "f"]);
  assert.ok(h.done);
  assert.equal(h.events.some((e) => e.t === "show"), false);
  assert.deepEqual(h.stacks, [980, 1040, 980]);
});

test("all-in preflop runs the board out with no more decisions", () => {
  const h = newHand([1000, 1000], 1, { 0: "As Ah", 1: "7c 2d" }, "Kd 9s 4h 3c 8d");
  play(h, [1, 1000], [0, "c"]);
  assert.ok(h.done);
  assert.equal(h.board.length, 5);
  assert.deepEqual(h.stacks, [2000, 0]);
});

test("antes are dead money: in the pot, not part of anyone's bet", () => {
  const h = newHand([1000, 1000, 1000], 0, {}, "", 10, 20, 5);
  assert.deepEqual(h.stacks, [995, 985, 975]);
  assert.equal(h.pot, 45);
  assert.equal(h.legal().toCall, 20);
  assert.deepEqual(h.events.slice(0, 3).map((e) => e.t), ["ante", "ante", "ante"]);
});

test("a walk with antes: the big blind takes antes and blinds", () => {
  const h = newHand([1000, 1000, 1000], 0, {}, "", 10, 20, 5);
  play(h, [0, "f"], [1, "f"]);
  assert.deepEqual(h.stacks, [995, 985, 1020]);
});

test("all-in from the ante: can only win the main pot", () => {
  // Seat 2 (big blind) has 3 chips: all-in on the ante, posts no blind. Best hand, but only 3 chips in.
  const h = newHand([1000, 1000, 3], 0, { 0: "Kh Kd", 1: "Qh Qd", 2: "As Ad" }, "2c 7d 9h Js 4c", 10, 20, 5);
  assert.equal(h.allIn[2], true);
  play(h, [0, "c"], [1, "c"]);
  play(h, [1, "x"], [0, "x"], [1, "x"], [0, "x"], [1, "x"], [0, "x"]);
  assert.ok(h.done);
  // Main pot 3 x 3 = 9 to the aces. Side pot 22 x 2 = 44 to the kings.
  assert.deepEqual(h.stacks, [1019, 975, 9]);
  assert.equal(chips(h), 2003);
});

test("a short big blind still has to be called in full", () => {
  const h = newHand([1000, 1000, 15], 0);
  assert.equal(h.stacks[2], 0);
  assert.equal(h.legal().toCall, 20);
});
