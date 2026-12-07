# Roadmap

v2 is built in slices, one at a time. Each slice ends in a check that says it worked. Issues for a slice are written when that slice starts, not before. What v2 must do is in [`v2-spec.md`](v2-spec.md); known bugs and risks are in the [audit](audit/pokerbot-showdown-audit.md).

**Planning numbers:** 4 to 16 teams, 10 as the working guess. The event is the week of Dec 7, 2026. Whatever is merged and checked by then is what ships.

## Now

### 1. Event safety
- "Download all bots" and "Import bots" on `/gm` and the laptop backup.
- Lock snapshot: the final uses each team's newest version saved at or before the lock time.
- Self-hosted fonts, so the app builds with no internet.
- `parseRule` builds a fresh object, so junk fields aren't saved.

**Check:** on the backup laptop with wifi off, build the app, import the bots exported from production, and run the final. It matches the same seed run on production.

Human step, not code: put Upstash on pay-as-you-go (audit Tier 1 #1).

## Next

### 2. Strategy chart bot (engine only, no UI)
The hand categories, situations, chart, reads and short-stack grid from the spec, in the engine, plus a skill test.

**Check:** charts built by following the lessons beat random charts by a margin well outside noise.

## Later

### 3. Chart builder and per-cell report
The builder for the chart, in plain words, and a report showing chips won or lost per cell.

**Check:** a quick playtest with someone who didn't build it.

### 4. Scrimmages vs the room
- Scrimmages against the room, and "test vs the room".
- Scouting cards per opponent, with a nemesis line: the opponent who took the most chips from you, and their tendency.
- "What if" replays: a costly hand replayed on the same deal with the other choice ("calling here would have won 340 chips").
- Same-deal version compare: a new version and the old one play identical deals, so the ± range is tight enough to show small real gains.
- A version timeline: each saved version's scrimmage result, labeled with what changed.
- The team's chart cell shown on the projector when it decides a big pot.

**Check:** adapting pays. A team that changes its weakest cells based on its report climbs the next scrimmage; random changes don't.

### 5. Snack squad arcade skin and projector show
The new look and the projector show, including the 10-seat layout at 1280x720 (audit Tier 1 #9).

**Check:** the show reads clearly from the back of the room at projector resolution.

### 6. Hardening
Load test, dry run and freeze. The final's game count is picked by a stability test (audit Tier 1 #3).

**Check:** a dry run with about 10 teams, then the tagged build runs the final on the backup laptop with wifi off.

## Parked

Audit Tier 1 #4 (500-game test runs with a ± range), #8 (the "raiser" wording) and #10 (hand names like "K4s" in reasons) are skipped for now.
