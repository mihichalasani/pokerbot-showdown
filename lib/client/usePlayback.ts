"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FRAME_WEIGHT, type Frame } from "@/lib/replay/frames";

/** Never faster or slower than this per action, whatever the target length. */
const MIN_FRAME_MS = 450;
const MAX_FRAME_MS = 4500;
export const SPEEDS = [1, 2, 4];

/**
 * Plays frames back so the whole game fills `targetMs`: a short game plays slower, a long one faster.
 * Space pauses, arrows jump between hands, 1/2/4 set the speed.
 */
export function usePlayback(frames: Frame[], targetMs: number) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = Math.max(0, frames.length - 1);
  const baseMs = useMemo(() => {
    const weight = frames.reduce((a, f) => a + FRAME_WEIGHT[f.kind], 0) || 1;
    return Math.min(MAX_FRAME_MS, Math.max(MIN_FRAME_MS, targetMs / weight));
  }, [frames, targetMs]);

  useEffect(() => {
    if (!playing || i >= last) return;
    const t = setTimeout(() => setI((x) => Math.min(last, x + 1)), (baseMs * FRAME_WEIGHT[frames[i].kind]) / speed);
    return () => clearTimeout(t);
  }, [i, playing, speed, baseMs, frames, last]);

  const jumpHand = useCallback((dir: 1 | -1) => {
    setI((x) => {
      const starts = frames.flatMap((f, k) => (f.kind === "start" ? [k] : []));
      if (dir === 1) return starts.find((k) => k > x) ?? last;
      const current = [...starts].reverse().find((k) => k <= x) ?? 0;
      return x - current > 1 ? current : [...starts].reverse().find((k) => k < current) ?? 0;
    });
  }, [frames, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input, select, textarea, button")) return; // let focused controls work
      if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === "ArrowRight") jumpHand(1);
      else if (e.key === "ArrowLeft") jumpHand(-1);
      else if (["1", "2", "4"].includes(e.key)) setSpeed(Number(e.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jumpHand]);

  return {
    index: i, frame: frames[i], done: i >= last, progress: last ? i / last : 1,
    playing, toggle: () => setPlaying((p) => !p), speed, setSpeed, jumpHand,
  };
}
