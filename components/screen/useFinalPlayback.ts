import { useMemo, useState } from "react";
import { usePlayback } from "@/lib/client/usePlayback";
import { handFrames } from "@/lib/replay/frames";
import type { FinalResult } from "@/lib/server/final";

/** Target length of the featured game's playback. Tune in the dry run. */
export const DEFAULT_MINUTES = 18;
export const LENGTHS = [8, 12, 15, 18, 20, 25];

/** The featured game's frames and playback, shared by the standard and Snack Squad final screens. */
export function useFinalPlayback(final: FinalResult) {
  const { meta, logs } = final;
  const names = useMemo(() => meta.featured.seats.map((team) => meta.teams[team].name), [meta]);
  const colors = useMemo(() => meta.featured.seats.map((team) => meta.teams[team].color), [meta]);
  const frames = useMemo(() => logs.flatMap((log) => handFrames(log, names)), [logs, names]);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const playback = usePlayback(frames, minutes * 60_000);
  return { names, colors, minutes, setMinutes, playback, revealed: Math.round(playback.progress * meta.games) };
}
