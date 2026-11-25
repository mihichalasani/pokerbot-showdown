import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { GROUP_PRESETS, groupById, groupOf, groupState, HAND_GROUPS, rangeFromGroups, setGroup } from "../lib/bot/groups";
import { ALL_HANDS } from "../lib/bot/hands";
import { playShare, SEAT_GROUPS } from "../lib/bot/ranges";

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

test("quick fills go from tight to loose", () => {
  const shares = GROUP_PRESETS.map((p) => playShare(rangeFromGroups(p.choices)));
  assert.deepEqual(GROUP_PRESETS.map((p) => p.name), ["Tight", "Medium", "Loose"]);
  assert.ok(shares[0] < shares[1] && shares[1] < shares[2], shares.join(" "));
});
