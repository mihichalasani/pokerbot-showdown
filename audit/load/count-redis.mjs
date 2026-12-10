// Preload for `next start` that counts Redis commands the server sends, without changing the app.
// lib/server/store.ts sends every command batch to `${REDIS_URL}/pipeline`, so each batch's length
// is its command count. Totals go to the file in REDIS_COUNT_FILE once a second.
// Use: REDIS_COUNT_FILE=/tmp/count.json NODE_OPTIONS="--import ./audit/load/count-redis.mjs" npx next start
import { writeFileSync } from "node:fs";

const COUNT_FILE = process.env.REDIS_COUNT_FILE;
const totals = { commands: 0, batches: 0 };
const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.endsWith("/pipeline") && typeof init?.body === "string") {
    totals.commands += JSON.parse(init.body).length;
    totals.batches += 1;
  }
  return realFetch(input, init);
};

if (COUNT_FILE) setInterval(() => writeFileSync(COUNT_FILE, JSON.stringify(totals)), 1000).unref();
