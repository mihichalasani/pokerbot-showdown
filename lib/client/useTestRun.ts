"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TEST_GAMES } from "@/lib/sim/formats";
import type { WorkerMessage } from "@/lib/sim/test.worker";
import type { TestRequest, TestResult } from "@/lib/sim/testRun";

export interface TestState {
  running: boolean;
  done: number;
  total: number;
  result: TestResult | null; // the last finished run stays on screen while a new one runs
  error: string;
}

/** Runs test games in a Web Worker so the builder never freezes. Starting a new run cancels the old one. */
export function useTestRun() {
  const [state, setState] = useState<TestState>({ running: false, done: 0, total: 0, result: null, error: "" });
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);

  const run = useCallback((req: TestRequest) => {
    worker.current?.terminate();
    const w = new Worker(new URL("../sim/test.worker.ts", import.meta.url));
    worker.current = w;
    setState((s) => ({ ...s, running: true, done: 0, total: req.games ?? TEST_GAMES, error: "" }));
    w.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const m = e.data;
      if (m.type === "progress") {
        setState((s) => ({ ...s, done: m.done, total: m.total }));
        return;
      }
      setState((s) => (m.type === "done" ? { ...s, running: false, result: m.result } : { ...s, running: false, error: m.message }));
      w.terminate();
    };
    w.onerror = (e) => {
      setState((s) => ({ ...s, running: false, error: e.message || "The test run crashed. Try again." }));
      w.terminate();
    };
    w.postMessage(req);
  }, []);

  return { ...state, run };
}
