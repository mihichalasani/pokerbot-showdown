import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsFor } from "../lib/bot/chartConfig";
import { actionLabel } from "../lib/bot/chartWords";

test("the checked-to column offers check and bets, the bet columns fold, call and raises", () => {
  assert.deepEqual(actionsFor("checked-to").map((action) => actionLabel(action, "checked-to")), ["CHECK", "BET 1/3", "BET 2/3", "POT", "ALL IN"]);
  for (const situation of ["small-bet", "big-bet"] as const) {
    assert.deepEqual(actionsFor(situation).map((action) => actionLabel(action, situation)), ["FOLD", "CALL", "RAISE 1/3", "RAISE 2/3", "POT", "ALL IN"]);
  }
});
