import { test } from "node:test";
import assert from "node:assert/strict";
import { STARTER_CONFIG } from "../lib/bot/config";
import { groupById, groupState, HAND_GROUPS, setGroup } from "../lib/bot/groups";
import { playShare, SEAT_GROUPS } from "../lib/bot/ranges";
import { averageShare, BOT_STYLES, styleOf, styleRanges, TOO_FEW_HANDS, TOO_MANY_HANDS } from "../lib/bot/styles";

test("the starter bot is the Balanced style", () => {
  assert.equal(styleOf(STARTER_CONFIG.ranges), "balanced");
});

test("styles go from picky to loose, and none sets off the too-few or too-many warning", () => {
  const shares = BOT_STYLES.map((s) => averageShare(styleRanges(s)));
  assert.deepEqual(BOT_STYLES.map((s) => s.name), ["Picky", "Balanced", "Loose"]);
  assert.ok(shares[0] < shares[1] && shares[1] < shares[2], shares.join(" "));
  for (const x of shares) assert.ok(x >= TOO_FEW_HANDS && x <= TOO_MANY_HANDS, `${x}`);
});

test("every style is stricter early than late, and shows one clear choice per group", () => {
  for (const s of BOT_STYLES) {
    const r = styleRanges(s);
    assert.ok(playShare(r.early) <= playShare(r.middle) && playShare(r.middle) <= playShare(r.late), s.id);
    for (const seat of SEAT_GROUPS) for (const g of HAND_GROUPS) assert.notEqual(groupState(r[seat], g), "mixed", `${s.id} ${seat} ${g.id}`);
  }
});

test("changing one group by hand makes it Custom, and picking the style again matches", () => {
  const r = styleRanges(BOT_STYLES[1]);
  const changed = { ...r, late: setGroup(r.late, groupById("rest"), "call") };
  assert.equal(styleOf(changed), null);
  assert.equal(styleOf(styleRanges(BOT_STYLES[1])), "balanced");
  assert.equal(styleOf({ early: {}, middle: {}, late: {}, blinds: {} }), null);
});
