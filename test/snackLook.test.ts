import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOK_COLORS, lookFor } from "../components/snack/snackLook";
import { GRID_SIZE, spriteGrid } from "../components/snack/spriteGrid";
import { COLORS } from "../lib/server/teams";

test("every team color has its own snack look", () => {
  assert.deepEqual([...LOOK_COLORS].sort(), [...COLORS].sort());
  const looks = COLORS.map((color) => JSON.stringify(lookFor(color)));
  assert.equal(new Set(looks).size, COLORS.length);
});

test("every look draws a 20x20 sprite with an outline", () => {
  for (const color of COLORS) {
    const grid = spriteGrid(lookFor(color));
    assert.equal(grid.length, GRID_SIZE);
    assert.ok(grid.every((line) => line.length === GRID_SIZE));
    assert.ok(grid.flat().includes("#0b0914"), `${color} has an ink outline`);
  }
});

test("the pixel font never joins letters: its fi ligature turns \"final\" into \"Anal\"", async () => {
  const { ARCADE_TEXT } = await import("../components/snack/arcade");
  assert.equal(ARCADE_TEXT.fontVariantLigatures, "none");
});
