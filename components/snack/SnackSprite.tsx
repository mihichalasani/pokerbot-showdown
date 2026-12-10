import { useMemo } from "react";
import type { Look } from "@/lib/snackLook";
import { lookFor } from "./snackLook";
import { GRID_SIZE, spriteGrid } from "./spriteGrid";

/**
 * A team's snack, drawn pixel by pixel with one box-shadow (as in the mockup), `pixel` px per pixel.
 * Draws the team's picked `look`, or its color's snack until it picks one.
 */
export function SnackSprite({ color, look, pixel = 4, bob = false, label }: { color: string; look?: Look; pixel?: number; bob?: boolean; label: string }) {
  const shadow = useMemo(() => {
    const grid = spriteGrid(look ?? lookFor(color));
    return grid.flatMap((line, y) => line.flatMap((cell, x) => (cell ? [`${x * pixel}px ${y * pixel}px 0 0 ${cell}`] : []))).join(",");
  }, [color, look, pixel]);
  const size = GRID_SIZE * pixel;
  return (
    <div role="img" aria-label={label} style={{ position: "relative", width: size, height: size, flexShrink: 0, animation: bob ? "snack-bob 1s steps(1, end) infinite" : "none" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: pixel, height: pixel, boxShadow: shadow }} />
    </div>
  );
}
