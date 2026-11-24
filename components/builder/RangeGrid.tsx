"use client";

import { useRef } from "react";
import { GRID } from "@/lib/bot/hands";
import type { Paint } from "@/lib/bot/ranges";

export type Tool = Paint | "fold";

/** Smaller than the smallest cell, so a drag can't skip one. */
const DRAG_STEP_PX = 6;

const CELL: Record<Tool, React.CSSProperties> = {
  raise: { background: "var(--tomato)", color: "var(--ink)" },
  call: { background: "var(--sun)", color: "var(--ink)" },
  fold: { background: "var(--fold)", color: "#5d6280" }, // 5.6:1
};

/**
 * The 13x13 starting-hand grid. Click or drag to paint with the current tool. Clicking a cell that
 * already has the tool's paint clears it, and a drag keeps doing whatever its first cell did.
 */
export function RangeGrid({ range, tool, onPaint }: { range: Record<string, Paint>; tool: Tool; onPaint: (hand: string, paint: Tool) => void }) {
  const drag = useRef<{ paint: Tool; seen: Set<string>; x: number; y: number } | null>(null);
  const paintFor = (hand: string): Tool => ((range[hand] ?? "fold") === tool ? "fold" : tool);
  const handAt = (x: number, y: number) =>
    (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>("[data-hand]")?.dataset.hand;

  function down(e: React.PointerEvent<HTMLDivElement>) {
    const hand = (e.target as HTMLElement).closest<HTMLElement>("[data-hand]")?.dataset.hand;
    if (!hand || e.button !== 0) return;
    e.preventDefault();
    const paint = paintFor(hand);
    drag.current = { paint, seen: new Set([hand]), x: e.clientX, y: e.clientY };
    onPaint(hand, paint);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    // A fast drag jumps several cells between events, so check every few pixels along the way.
    const steps = Math.max(1, Math.ceil(Math.hypot(e.clientX - d.x, e.clientY - d.y) / DRAG_STEP_PX));
    for (let k = 1; k <= steps; k++) {
      const hand = handAt(d.x + ((e.clientX - d.x) * k) / steps, d.y + ((e.clientY - d.y) * k) / steps);
      if (hand && !d.seen.has(hand)) {
        d.seen.add(hand);
        onPaint(hand, d.paint);
      }
    }
    d.x = e.clientX;
    d.y = e.clientY;
  }
  const up = () => { drag.current = null; };

  return (
    <div
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      style={{
        display: "grid", gridTemplateColumns: "repeat(13, minmax(0, 1fr))", gap: 3, padding: 8,
        border: "var(--line)", borderRadius: 14, background: "var(--paper)", touchAction: "none", userSelect: "none",
      }}
    >
      {GRID.flat().map((hand) => {
        const paint: Tool = range[hand] ?? "fold";
        return (
          <button
            key={hand} type="button" data-hand={hand} aria-label={`${hand}: ${paint}`}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPaint(hand, paintFor(hand)); } }}
            style={{
              ...CELL[paint], aspectRatio: "1", minWidth: 0, padding: 0, border: 0, borderRadius: 5,
              font: "700 clamp(8px, 1.1vw, 11px) var(--font-body), sans-serif", cursor: "pointer", overflow: "hidden",
            }}
          >
            {hand}
          </button>
        );
      })}
    </div>
  );
}
