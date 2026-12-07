# Roadmap

v2 is built in slices, one at a time. Each slice ends in a check that says it worked. Issues for a slice are written when that slice starts, not before. What v2 must do is in [`v2-spec.md`](v2-spec.md); known bugs and risks are in the [audit](audit/pokerbot-showdown-audit.md).

**Planning numbers:** 4 to 16 teams, 10 as the working guess. The event is **Wednesday Dec 9, 2026**. We're attempting every slice, with v1 always shippable.

## Schedule

| When | Work | Ends with |
|---|---|---|
| Mon Dec 7 (today) | Slice 1, plus audit #4 (test runs) and #3 (final games) | v1 deployable tonight |
| Mon night to Tue noon | Slices 2 and 3, behind `V2_ENABLED` (off by default) | Slice 2 and 3 checks |
| Tue morning | Load test right after the Redis cut (#7) merges, then slice 4 lite and slice 5 lite | Load test under budget, slice 4 and 5 checks |
| **Tue 3pm** | **Go/no-go** | v2 passes the skill test in sims and a quick 3-person playtest, or we ship with the flag off |
| Tue evening | Slice 6: dry run, `docs/runbook.md`, freeze, tag, offline backup test | Slice 6 check |

**`V2_ENABLED`** switches the whole app between v1 and v2 cleanly: builder, bot, tests, scrimmages, the final and the projector. Each setting has a test. With the flag off, the app is v1 as deployed tonight.

**Who owns what** (so Codex and Claude never touch the same files):

| Agent | Owns | Work |
|---|---|---|
| Codex | `lib/poker`, `lib/bot`, `lib/sim`, `audit/skill` and their tests | Audit #4 and #3, `parseRule` (#5), slice 2, and a types-only PR for `ChartConfig` and per-cell stats first |
| Claude | `app/`, `components/`, `content/`, `lib/server`, `lib/client` | Slice 1 (minus the engine items), the Redis cut, export and import, the test page showing 500-game results (#10), slice 3 UI (built on Codex's types once merged), slice 4 lite, slice 5 lite, the `V2_ENABLED` switch in the app. Reviews every Codex PR before its own work |

Need a change in the other agent's files? Open an issue for them.

**Rules for speed:**
- Keep PRs small, so Jerome can merge as soon as review and CI pass. Only Jerome or Mihika merge.
- Split the work so Codex and Claude never touch the same files.
- Anything that doesn't fit by Tuesday noon goes to "After the event" below instead of being rushed.

## Now (Mon Dec 7)

### 1. Event safety
- "Download all bots" and "Import bots" (GM-only) on `/gm` and the laptop backup, restoring teams, join codes and event state as well as bots.
- Lock snapshot: the final uses each team's newest version saved at or before the lock time.
- Self-hosted fonts, so the app builds with no internet.
- `parseRule` builds a fresh object, so junk fields aren't saved.
- Fewer Redis commands, so the event fits Upstash's free tier: one event snapshot key, slower polling, an estimate under 100k commands for event day.
- Test runs of 500 games across the worker pool, shown with a ± range (audit Tier 1 #4).
- The final at 20,000 games, with a timing note from the projector laptop (audit Tier 1 #3).

**Check:** on the backup laptop with wifi off, build the app, import the bots exported from production, and run the final. It matches the same seed run on production.

## Next (Mon night to Tue noon, behind `V2_ENABLED`)

### 2. Strategy chart bot (engine only, no UI)
The hand categories, situations, chart, reads and short-stack grid from the spec, in the engine, plus a skill test.

**Check:** charts built by following the lessons beat random charts by a margin well outside noise.

### 3. Chart builder and per-cell report
The builder for the chart, in plain words, and a report showing chips won or lost per cell.

**Check:** a quick playtest with someone who didn't build it.

## Tue morning

### Load test
Right after the Redis cut (#7) merges: `npm run seed -- --teams 16` against a preview deploy, with builders open, while watching Upstash's command counter. Record the number in the PR. If it's over budget there's still time to fix it.


### 4. Scrimmages vs the room (lite)
- Scrimmages run on `/gm` with the existing runner. No backend worker or Postgres before the event.
- Private per-team reports.
- Scouting cards per opponent.

**Check:** adapting pays. A team that changes its weakest cells based on its report climbs the next scrimmage; random changes don't.

### 5. Snack squad arcade skin and projector show (lite)
Snack squad pixel sprites and the arcade skin on the builder, the test page and the projector, including the 10-seat layout at 1280x720 (audit Tier 1 #9).

**Check:** the show reads clearly from the back of the room at projector resolution.

## Tue evening

### 6. Hardening
Dry run, `docs/runbook.md`, freeze, tag, offline backup test.

**Check:** a dry run with about 10 teams, then the tagged build runs the final on the backup laptop with wifi off.

## After the event

If we're ahead at Tuesday's go/no-go, the first one back is **same-deal version compare**: it's the biggest help for making changes feel real.

Moved here from slice 4 and 5, or because they won't fit by Tuesday noon:
- A backend sim worker, a job table and Postgres; "test vs the room" on the server.
- A nemesis line on the scouting card: the opponent who took the most chips from you, and their tendency.
- "What if" replays: a costly hand replayed on the same deal with the other choice ("calling here would have won 340 chips").
- Same-deal version compare: a new version and the old one play identical deals, so the ± range is tight enough to show small real gains.
- A version timeline: each saved version's scrimmage result, labeled with what changed.
- The team's chart cell shown on the projector when it decides a big pot.

## Parked

Audit Tier 1 #8 (the "raiser" wording) and #10 (hand names like "K4s" in reasons). Skipped for now.
