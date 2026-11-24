"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PoolMessage } from "@/lib/sim/pool.worker";
import { mergeParts, type PoolPart, type PoolResult, splitGames } from "@/lib/sim/pool";
import type { Contender } from "@/lib/sim/series";

/** Leave one core for the page itself; more than 8 workers stops helping. */
const MAX_WORKERS = 8;

export interface PoolState {
  running: boolean;
  done: number;
  total: number;
  error: string;
}

/** Run a scrimmage or the final across Web Workers. run() resolves with the merged result. */
export function usePool() {
  const [state, setState] = useState<PoolState>({ running: false, done: 0, total: 0, error: "" });
  const workers = useRef<Worker[]>([]);
  const stop = () => { workers.current.forEach((w) => w.terminate()); workers.current = []; };
  useEffect(() => stop, []);

  const run = useCallback((contenders: Contender[], seed: string, games: number, featured: boolean): Promise<PoolResult> => {
    stop();
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 2 : 2;
    const slices = splitGames(games, Math.min(MAX_WORKERS, Math.max(1, cores - 1)));
    setState({ running: true, done: 0, total: games, error: "" });
    return new Promise((resolve, reject) => {
      const parts: PoolPart[] = [];
      const fail = (message: string) => { stop(); setState((s) => ({ ...s, running: false, error: message })); reject(new Error(message)); };
      for (const slice of slices) {
        const w = new Worker(new URL("../sim/pool.worker.ts", import.meta.url));
        workers.current.push(w);
        w.onerror = (e) => fail(e.message || "A simulation worker crashed");
        w.onmessage = (e: MessageEvent<PoolMessage>) => {
          const m = e.data;
          if (m.type === "game") return setState((s) => ({ ...s, done: s.done + 1 }));
          if (m.type === "error") return fail(m.message);
          parts.push(m.part);
          w.terminate();
          if (parts.length === slices.length) {
            workers.current = [];
            setState((s) => ({ ...s, running: false, done: games }));
            resolve(mergeParts(contenders, parts));
          }
        };
        w.postMessage({ contenders, seed, firstGame: slice.firstGame, games: slice.games, featured: featured && slice.firstGame === 0 });
      }
    });
  }, []);

  return { ...state, run };
}
