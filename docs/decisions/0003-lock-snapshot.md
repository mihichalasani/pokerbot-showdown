# 0003. Saves pass a lock check inside Redis, so the final plays the last save committed before the lock

**Status:** Accepted (chosen by Jerome) · **Date:** 2026-12-07

## Context
The final and scrimmages after the lock read each team's config from `/api/gm/configs`. The save route checked the lock and then wrote in a separate step, so a save already past the check could land after the lock, and the final could include or miss it depending on how fast the GM clicked Run (audit Tier 1 #5). Filtering by a timestamp, or waiting a few seconds before freezing, still leaves a gap, because a client timeout doesn't stop Redis from applying a write later.

## Decision
- **Saves** run one Lua script that reads the event record and Redis's clock, and writes the version (with `savedAt` from that clock) only if the event isn't locked. Redis runs scripts one at a time, so a save is either committed before the lock or refused. The event record is the only lock state, so nothing can disagree with it, and events locked before this change are honored. The memory store runs the same logic synchronously.
- The script's lock check is a Lua copy of `isLocked` that reads `phase` and `buildEndsAt` from the event JSON. A test pins that JSON shape.
- **The final** plays each team's latest version. Once locked nothing new lands, so every lookup and every re-run agree, with no waiting.
- **The lock time** is `lockedAt`, or `buildEndsAt` when the clock ran out (`lockTime()` in `lib/event.ts`). Clicking Lock again, or moving on to the final, never moves it. Extend or Start Build reopens saving.

## Consequences
- A save sent just before the lock but committed after it is refused with the "Bots are locked" message.
- The Lua script needs Redis's `TIME` inside a script (allowed since Redis 5). It must be checked against Upstash on a preview deploy before the event; tests only cover the memory version.
- The save route no longer reads the event first, which saves one Redis command per save.
- The backup export (#2) only needs the event record for the lock to hold on the backup laptop.
