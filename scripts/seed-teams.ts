// Fills a running server with fake teams, each with its own saved bot, through the real APIs.
// For trying the show end to end, the dry run, and load testing.
// Run: npm run seed -- --teams 8 [--url http://localhost:3000] [--key gm]
import { type BotConfig, STARTER_CONFIG } from "../lib/bot/config";
import { rangesFrom, SEAT_GROUPS } from "../lib/bot/ranges";
import { makeRng } from "../lib/poker/rng";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const URL_BASE = arg("url", "http://localhost:3000");
const KEY = arg("key", "gm");
const COUNT = Number(arg("teams", "8"));

const NAMES = [
  "All-In Alchemists", "River Rats", "Nuts & Bolts", "Chip Happens", "Pocket Rockets", "Fold Harder",
  "Big Blind Energy", "Snake Eyes", "Bluff Daddies", "Flush Gordon", "Royal Flushers", "Check Mates",
];
const rng = makeRng("seed-teams");
const r = (lo: number, hi: number) => Math.round((lo + rng.next() * (hi - lo)) * 100) / 100;

/** A plausible team config: somewhere around the starter, sometimes far from it. */
function teamConfig(): BotConfig {
  const spec = Object.fromEntries(SEAT_GROUPS.map((s) => [s, [r(0.05, 0.3), r(0, 0.2)]])) as Parameters<typeof rangesFrom>[0];
  return {
    ...STARTER_CONFIG,
    ranges: rangesFrom(spec),
    aggression: { flop: r(0.2, 0.9), turn: r(0.2, 0.8), river: r(0.1, 0.7) },
    bluff: r(0, 0.35), betSize: r(0.4, 1.2), callThreshold: r(0.25, 0.65), shortStackBB: Math.round(r(0, 20)),
  };
}

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(URL_BASE + path, { ...init, headers: { "content-type": "application/json", ...init.headers } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(body)}`);
  return { res, body };
}

async function main() {
  for (let i = 0; i < COUNT; i++) {
    const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : "");
    const { body } = await call("/api/gm/teams", { method: "POST", headers: { "x-gm-key": KEY }, body: JSON.stringify({ name, members: ["Player A", "Player B"] }) });
    const { res } = await call("/api/login", { method: "POST", body: JSON.stringify({ code: body.team.code }) });
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const saves = 1 + rng.int(3); // a few versions, like a real team iterating
    for (let v = 0; v < saves; v++) await call("/api/config", { method: "POST", headers: { cookie }, body: JSON.stringify({ config: teamConfig() }) });
    console.log(`${body.team.code}  ${name}  (${saves} saves)`);
  }
  console.log(`\nAdded ${COUNT} teams to ${URL_BASE}. Open ${URL_BASE}/gm to run the event.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
