import { type EventState, isLocked } from "@/lib/event";
import type { Script } from "./store";

// The save gate: whether a team's save can still be written, checked by Redis in the same step as
// the write. Lock, Extend and every other event change rewrite the gate before the event itself, so a
// save Redis commits after the gate closes is refused, and the newest committed save is what the final plays.
// See docs/decisions/0003-lock-snapshot.md.

export const GATE_KEY = "pbs:savegate";
const OPEN = "open";
const CLOSED = "closed";

/** "closed" once locked, the build clock's end time (ms) while building, otherwise "open". */
export function gateValue(event: EventState, now: number): string {
  if (isLocked(event, now)) return CLOSED;
  if (event.phase === "build" && event.buildEndsAt !== null) return String(event.buildEndsAt);
  return OPEN;
}

/**
 * Write a config version only if the gate is open, using Redis's clock for both the check and `savedAt`.
 * KEYS: gate, version counter, version list. ARGV: config JSON, versions to keep, and (memory only) a test clock.
 * Returns [version, savedAt], or null when the gate is closed.
 */
export const SAVE_IF_OPEN: Script = {
  lua: `
local gate = redis.call('GET', KEYS[1]) or '${OPEN}'
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
if gate == '${CLOSED}' then return nil end
if gate ~= '${OPEN}' and now >= tonumber(gate) then return nil end
local version = redis.call('INCR', KEYS[2])
redis.call('LPUSH', KEYS[3], '{"v":' .. version .. ',"savedAt":' .. now .. ',"config":' .. ARGV[1] .. '}')
redis.call('LTRIM', KEYS[3], 0, tonumber(ARGV[2]) - 1)
return {version, now}
`,
  inMemory: ([gateKey, counterKey, listKey], [configJson, keep, testClock], call) => {
    const gate = (call("GET", gateKey) as string | null) ?? OPEN;
    const now = testClock ? Number(testClock) : Date.now();
    if (gate === CLOSED) return null;
    if (gate !== OPEN && now >= Number(gate)) return null;
    const version = Number(call("INCR", counterKey));
    call("LPUSH", listKey, `{"v":${version},"savedAt":${now},"config":${configJson}}`);
    call("LTRIM", listKey, 0, Number(keep) - 1);
    return [version, now];
  },
};
