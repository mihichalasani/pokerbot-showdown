// The builder starts one coordinator worker, which splits the test across the series workers.
import { mergeParts, splitGames, type PoolPart } from "./pool";
import type { PoolMessage } from "./pool.worker";
import { finishTest, testPoolJob, type TestRequest, type TestResult } from "./testRun";

const MAX_WORKERS = 8;
const PROGRESS_STEP = 5;

export type WorkerMessage =
  | { type: "progress"; done: number; total: number }
  | { type: "done"; result: TestResult }
  | { type: "error"; message: string };

const ctx = self as unknown as {
  postMessage(message: WorkerMessage): void;
  onmessage: ((event: MessageEvent<TestRequest>) => void) | null;
};

ctx.onmessage = ({ data: request }) => {
  const workers: Worker[] = [];
  let settled = false;
  const settle = (message: WorkerMessage) => {
    if (settled) return;
    settled = true;
    workers.forEach((worker) => worker.terminate());
    ctx.postMessage(message);
  };
  const fail = (error: unknown) => {
    settle({ type: "error", message: error instanceof Error ? error.message : String(error) });
  };

  try {
    const job = testPoolJob(request);
    const cores = navigator.hardwareConcurrency || 2;
    const slices = splitGames(job.games, Math.min(MAX_WORKERS, Math.max(1, cores - 1)));
    const parts: PoolPart[] = [];
    let done = 0;
    for (const slice of slices) {
      const worker = new Worker(new URL("./pool.worker.ts", import.meta.url));
      workers.push(worker);
      worker.onerror = (event) => fail(event.message || "A simulation worker crashed");
      worker.onmessage = ({ data: message }: MessageEvent<PoolMessage>) => {
        if (settled) return;
        if (message.type === "game") {
          done++;
          if (done % PROGRESS_STEP === 0 || done === job.games) {
            ctx.postMessage({ type: "progress", done, total: job.games });
          }
          return;
        }
        if (message.type === "error") return fail(message.message);
        parts.push(message.part);
        if (parts.length !== slices.length) return;
        try {
          const result = finishTest(request, mergeParts(job.contenders, parts));
          settle({ type: "done", result });
        } catch (error) {
          fail(error);
        }
      };
      worker.postMessage({ ...job, ...slice, featured: slice.firstGame === 0 });
    }
    if (slices.length === 0) fail("The test needs at least one game");
  } catch (error) {
    fail(error);
  }
};
