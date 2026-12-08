import assert from "node:assert/strict";
import { test } from "node:test";
import { chartCategory } from "../lib/bot/chartCategory";
import { chartRaiseTo, chartSituation } from "../lib/bot/chartSituation";
import { parseCards } from "../lib/poker/cards";
import { newHand, play } from "./helpers";

const category = (hole: string, board: string) => chartCategory(parseCards(hole), parseCards(board));
const threePlayersToFlop = (stacks = [1_000, 1_000, 1_000]) => {
  const hand = newHand(stacks, 0);
  play(hand, [0, "c"], [1, "c"], [2, "x"]);
  return hand;
};

test("a monster needs hole cards that improve the made hand", () => {
  assert.equal(category("As Ks", "Ad Kc 2h"), "monster");
  assert.equal(category("As Qh", "9d 9h 9s 2d 3c"), "nothing");
  assert.equal(category("9c Qh", "9d 9h 9s 2d 3c"), "monster");
  assert.equal(category("Ah 2h", "9d 9h 3s 5d 5c"), "nothing");
  assert.equal(category("Ac 2h", "3c 4c 5c 8c Kc"), "monster");
  assert.equal(category("Ah 2h", "3c 4c 5c 8c Kc"), "nothing");
});

test("overpairs and top pair with a queen or better are strong", () => {
  assert.equal(category("As Ah", "Kd 8c 2h"), "strong");
  assert.equal(category("Ks Qh", "Kd 8c 2h"), "strong");
  assert.equal(category("Ks Jh", "Kd 8c 2h"), "medium");
  assert.equal(category("8s Ah", "Kd 8c 2h"), "medium");
  assert.equal(category("Js Jh", "Kd 8c 2h"), "medium");
  assert.equal(category("2s Ah", "Kd 8c 2h"), "nothing");
});

test("eligible draws require a hole card, a future street and two ends for a straight", () => {
  assert.equal(category("As 3s", "9s 5s Kd"), "draw");
  assert.equal(category("Ah 3h", "9s 5s Ks Js"), "nothing");
  assert.equal(category("As 3s", "9s 5s Kd 2h 7d"), "nothing");
  assert.equal(category("5c Qd", "2s 3h 4c"), "draw");
  assert.equal(category("As Qd", "2s 3h 4c"), "nothing");
  assert.equal(category("Jc Qd", "Ts Ks 2d"), "draw");
  assert.equal(category("Qc Ad", "Js Ks 2d"), "nothing");
  assert.equal(category("4c 6d", "3s 5d Kh Kc"), "draw");
  assert.equal(category("5c 5d", "3s 4s 6h"), "medium");
});

test("the first bet is measured against the pot before it, even after callers", () => {
  const smallBet = threePlayersToFlop();
  assert.equal(chartSituation(smallBet.view()), "checked-to");
  assert.equal(chartRaiseTo("two-thirds-pot", smallBet.view()), 40);
  play(smallBet, [1, 30], [2, "c"]);
  assert.equal(chartSituation(smallBet.view()), "small-bet");
  play(smallBet, [0, "c"]);
  assert.equal(smallBet.view().potBeforeFirstBet, 0);
  assert.equal(chartSituation(smallBet.view()), "checked-to");

  const bigBet = threePlayersToFlop();
  play(bigBet, [1, 40]);
  assert.equal(chartRaiseTo("third-pot", bigBet.view()), 87);
  play(bigBet, [2, "c"]);
  assert.equal(bigBet.view().potBeforeFirstBet, 60);
  assert.equal(chartSituation(bigBet.view()), "big-bet");
});

test("a raise uses the big-bet column, even a small one or a short all-in", () => {
  const shortAllIn = threePlayersToFlop([1_000, 1_000, 70]);
  play(shortAllIn, [1, 20], [2, 50]);
  assert.equal(chartSituation(shortAllIn.view()), "big-bet");

  const minRaise = threePlayersToFlop();
  play(minRaise, [1, 20], [2, 40]);
  assert.equal(chartSituation(minRaise.view()), "big-bet");
});
