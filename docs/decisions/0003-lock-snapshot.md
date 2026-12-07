# 0003. The final plays a stored snapshot of every save stamped at or before the lock

**Status:** Accepted · **Date:** 2026-12-07

## Context
The final and scrimmages after the lock read each team's config from `/api/gm/configs`. Reading "the newest version" whenever the GM clicks Run let a save landing during the lock slip in (audit Tier 1 #5). Filtering by `savedAt <= lock time` alone isn't enough: a save stamped just before the lock can still be on its way to Redis, so two lookups could disagree, or the result could depend on how fast the GM clicked Run.

## Decision
- **The lock time** is `lockedAt`, or `buildEndsAt` when the clock ran out (`lockTime()` in `lib/event.ts`). Clicking Lock again, or moving on to the final, never moves it. Extend or Start Build opens a new window.
- **What counts:** every version with `savedAt` at or before the lock time. `savedAt` is taken after the version number, as close to the write as possible.
- **Settling:** the snapshot isn't taken until `SETTLE_MS` (10 s, twice the Redis timeout) after the lock, so every write stamped before the lock has landed. A Run inside that window waits for the rest of it.
- **Stored:** the first lookup after settling writes `pbs:locksnap:{lockTime}` (team id to version) with `SET NX`, so two GM tabs agree. Later lookups read it. It expires after 3 days.
- A team added after the lock isn't in the snapshot and plays what it had saved by the lock, if anything.

## Consequences
- Re-running the final with the same seed plays exactly the same bots.
- Run right after Lock can take up to 10 s longer. In practice the seed is picked in the room first, so it doesn't.
- The backup export (#2) must carry the `pbs:locksnap:*` keys and `lockedAt`, or the backup laptop would rebuild the snapshot from versions, which gives the same result only if every version is exported too.
