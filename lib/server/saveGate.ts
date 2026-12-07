import { type EventState, INITIAL_EVENT, isLocked } from "@/lib/event";
import type { Script } from "./store";

// The save gate: a team's save is written only if the event isn't locked, checked by Redis in the
// same step as the write. It reads the event record itself, so there is no second copy of the lock
// state to fall out of step. Once locked, nothing new lands, and the newest save is what the final plays.
// See docs/decisions/0003-lock-snapshot.md.

/**
 * Write a config version only if the event isn't locked, using Redis's clock for the check and `savedAt`.
 * The Lua copy of `isLocked` (lib/event.ts) reads the two fields it needs from the event JSON, which
 * setEvent always writes with JSON.stringify: locked in the locked, final or results phase, or in build
 * once the clock reaches buildEndsAt. Keep the two in step.
 * KEYS: event, version counter, version list. ARGV: config JSON, versions to keep, and (memory only) a test clock.
 * Returns [version, savedAt], or null when locked.
 */
export const SAVE_IF_OPEN: Script = {
  lua: `
local event = redis.call('GET', KEYS[1])
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
if event then
  local phase = string.match(event, '"phase":"(%a+)"')
  if phase == 'locked' or phase == 'final' or phase == 'results' then return nil end
  local buildEndsAt = string.match(event, '"buildEndsAt":(%d+)')
  if phase == 'build' and buildEndsAt and now >= tonumber(buildEndsAt) then return nil end
end
local version = redis.call('INCR', KEYS[2])
redis.call('LPUSH', KEYS[3], '{"v":' .. version .. ',"savedAt":' .. now .. ',"config":' .. ARGV[1] .. '}')
redis.call('LTRIM', KEYS[3], 0, tonumber(ARGV[2]) - 1)
return {version, now}
`,
  inMemory: ([eventKey, counterKey, listKey], [configJson, keep, testClock], call) => {
    const raw = call("GET", eventKey) as string | null;
    const event: EventState = raw ? { ...INITIAL_EVENT, ...(JSON.parse(raw) as EventState) } : INITIAL_EVENT;
    const now = testClock ? Number(testClock) : Date.now();
    if (isLocked(event, now)) return null;
    const version = Number(call("INCR", counterKey));
    call("LPUSH", listKey, `{"v":${version},"savedAt":${now},"config":${configJson}}`);
    call("LTRIM", listKey, 0, Number(keep) - 1);
    return [version, now];
  },
};
