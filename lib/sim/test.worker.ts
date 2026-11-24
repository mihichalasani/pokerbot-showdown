// Runs a test off the main thread so the builder stays responsive. Started by useTestRun().
import { runTest, type TestRequest, type TestResult } from "./testRun";

export type WorkerMessage =
  | { type: "progress"; done: number; total: number }
  | { type: "done"; result: TestResult }
  | { type: "error"; message: string };

const ctx = self as unknown as { postMessage(m: WorkerMessage): void; onmessage: ((e: MessageEvent<TestRequest>) => void) | null };

ctx.onmessage = (e) => {
  try {
    let last = 0;
    const result = runTest(e.data, (done, total) => {
      if (done - last >= 5 || done === total) { last = done; ctx.postMessage({ type: "progress", done, total }); }
    });
    ctx.postMessage({ type: "done", result });
  } catch (err) {
    ctx.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
