import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { dealtText, groupById, handsText, groupOf, groupState, groupStrength, HAND_GROUPS, rangeFromGroups, setGroup } from "../lib/bot/groups";
import { ALL_HANDS } from "../lib/bot/hands";
import { SEAT_GROUPS } from "../lib/bot/ranges";

test("every one of the 169 hands is in exactly one group", () => {
  const all = HAND_GROUPS.flatMap((g) => g.hands);
  assert.equal(all.length, 169);
  assert.deepEqual([...all].sort(), [...ALL_HANDS].sort());
  assert.equal(groupOf("A6o").id, "smallAcesMixed");
  assert.equal(groupOf("QJs").id, "highCards");
  assert.equal(groupOf("72o").id, "rest");
});

test("setting a group paints all of its hands, and reads back", () => {
  const big = groupById("bigAces");
  let range = rangeFromGroups({ bigPairs: "raise", smallPairs: "call" });
  assert.equal(groupState(range, groupById("bigPairs")), "raise");
  assert.equal(groupState(range, big), "fold");
  range = setGroup(range, big, "call");
  assert.equal(groupState(range, big), "call");
  assert.ok(big.hands.every((h) => range[h] === "call"));
  range = setGroup(range, big, "fold");
  assert.ok(big.hands.every((h) => range[h] === undefined));
  assert.equal(groupState({ AKs: "raise" }, big), "mixed");
});

test("the starter bot shows one clear choice per group in every seat", () => {
  for (const seat of SEAT_GROUPS) {
    for (const g of HAND_GROUPS) assert.notEqual(groupState(STARTER_CONFIG.ranges[seat], g), "mixed", `${seat} ${g.id}`);
  }
});

test("groups are listed strongest first, with Everything else last", () => {
  const listed = HAND_GROUPS.slice(0, -1).map(groupStrength);
  assert.deepEqual(listed, [...listed].sort((a, b) => b - a));
  assert.equal(HAND_GROUPS[0].id, "bigPairs");
  assert.equal(HAND_GROUPS.at(-1)!.id, "rest");
});

test("how often a group is dealt, in plain words", () => {
  assert.equal(dealtText(groupById("bigPairs")), "1 in 44 hands");
  assert.equal(dealtText(groupById("highCards")), "1 in 14 hands");
  assert.equal(dealtText(groupById("rest")), "7 in 10 hands");
  assert.equal(handsText(0.95), "10 in 10 hands");
  assert.equal(handsText(0.17), "1 in 6 hands");
});
