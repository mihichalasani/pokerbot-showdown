import assert from "node:assert/strict";
import { test } from "node:test";
import { v2Enabled } from "../lib/server/v2";

test("v2 is off when V2_ENABLED isn't set", () => {
  assert.equal(v2Enabled({}), false);
});

test("v2 is on only when V2_ENABLED is exactly true", () => {
  assert.equal(v2Enabled({ V2_ENABLED: "true" }), true);
  for (const value of ["false", "", "1", "TRUE", "yes"]) assert.equal(v2Enabled({ V2_ENABLED: value }), false, value);
});
