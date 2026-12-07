# Pokerbot Showdown v2: build and test spec for agents

For Claude Code, Codex, or a swarm of both. Paste the kickoff prompt below into each session. Put this file, the audit report, and the audit tools in the repo first (see Setup).

---

## Kickoff prompt (paste this)

> You are working on `pokerbot-showdown`, a no-code poker bot tournament for a 2-hour club event. Teams of 2-3 design a Texas Hold'em bot in a web UI, test it, and then every team's bot plays every other team's bot in a final.
>
> Read `docs/v2-spec.md` (this file), `docs/audit/pokerbot-showdown-audit.md`, and `CLAUDE.md` before doing anything.
>
> Your job is to make strategy matter: a team that understands poker and reads its feedback must beat a team that guesses, and the reason must be visible to them. Robustness and clarity matter more than features.
>
> Rules:
> - Work from GitHub issues. One issue, one branch, one small PR. Never push to `main`.
> - Every PR includes tests, updates any docs or lesson text it affects, and adds a decision record in `docs/decisions/` for any design choice.
> - Never merge your own PR. A different agent (Codex reviews Claude, Claude reviews Codex) reviews every PR against the checklist in this spec.
> - If something is ambiguous, open an issue labeled `needs-decision` and stop that work. Don't guess.
> - If you find a bug or risk outside your issue, open a new issue for it. Don't fix it in the same PR.
> - Run `npm run check` (typecheck, lint, tests, cross-check, skill tests) before opening a PR. Paste the result in the PR.

---

## Setup (once, by a human)

1. Add to the repo:
   - `docs/v2-spec.md`: this file
   - `docs/audit/pokerbot-showdown-audit.md`: the audit report
   - `audit/`: the unzipped tools (PokerKit cross-check, simulation experiments, API and browser tests)
2. GitHub:
   - Protect `main`: PRs only, 1 approving review, CI required.
   - Create the labels below.
3. Give agents access:
   - Claude Code: needs the GitHub connection or the repo cloned locally.
   - Codex: connect it to the repo.
4. Pick the event date. If it's under 1 week away, run Milestones 0 and 1 only.

**Labels:** `bug`, `risk`, `strategy`, `ux`, `test`, `infra`, `lesson`, `needs-decision`, `milestone-0` through `milestone-5`.

---

## The goal, in testable terms

The current version fails these. v2 is done when it passes them.

1. **Skill beats guessing.** Charts built by following the lessons beat 200 random charts, by a margin far outside noise.
2. **No single best answer.** No one chart wins against every realistic field. The best chart depends on who you're playing.
3. **Adapting pays.** A team that changes its weakest cells based on its report climbs the next scrimmage. A team making random changes doesn't.
4. **Feedback is true.** When the report says a cell is losing chips, it says the same thing on a different seed (given enough hands).
5. **The final is fair.** With a realistic field, the same team wins on at least 4 of 5 seeds, and the final finishes within the time budget on the projector laptop.
6. **A beginner gets it.** In a playtest, people who didn't build it can explain why their bot won or lost a hand, using the app's words.

---

## Design rules

These are the user's requirements. Every PR is reviewed against them.

1. **No raw percentages to tune.** Nobody should have to wonder what 55% vs 56% means. Every choice is a discrete, plain-language option, like "call," "bet ⅔ pot," or "fold."
2. **Every choice shows its effect.** If a setting exists, the report must be able to show what it did. Settings that can't be measured get removed.
3. **Exact words, defined once.** "Big bet" means something specific, like "more than half the pot." Every term in the UI is defined in one glossary and used the same way in lessons, help text, replays, and reports.
4. **Plain code.** No clever shortcuts, no single-letter names, no comment that excuses confusing code. A reader never has to guess what a function assumes.
5. **Small files, separated by concern.** The engine knows nothing about the UI or the server.
6. **Deterministic.** Same seed, same bots, same result, everywhere.

---

## The strategy model (replaces the sliders)

### Preflop

- Keep the range grid by seat group (early, middle, late, blinds): raise, call, or fold for each hand group.
- Add a second grid for **facing a raise**: re-raise, call, or fold.

### After the flop: the strategy chart

The engine sorts every hand into one category, using exact, documented rules built on the existing evaluator:

| Category | Exact meaning (agents finalize in a decision record) |
|---|---|
| Monster | Two pair or better that uses your hole cards |
| Strong | Top pair with a good kicker, or an overpair |
| Medium | Top pair with a weak kicker, middle pair, or an underpair |
| Draw | 4 to a flush, or 4 to an open-ended straight |
| Nothing | Everything else |

Situations, with exact definitions:
- Checked to you, or first to act
- Facing a small bet (up to half the pot)
- Facing a big bet (more than half the pot)
- Facing a raise

Each cell gets one action:
- **Check or fold**
- **Call**
- **Bet or raise ⅓ pot**
- **Bet or raise ⅔ pot**
- **Bet or raise full pot**
- **All-in**

Allow one optional mixed choice per cell, "half the time X, otherwise Y," for bluffs. Show it as words, not a percentage.

**Multiway toggle:** "When 3 or more players are in the pot, play one category tighter," shown as a plain on/off.

### Short stacks

At or below a set number of big blinds (10, 15, or 20, picked from a dropdown), the bot only goes all-in or folds, using a separate all-in grid.

### Reads (replaces the % rules)

Adjustments are triggered by plain opponent types from the scouting report:
- "folds a lot"
- "calls a lot"
- "bets a lot"
- "rarely bluffs"

Each type is defined by comparing the opponent to the table, for example "folds more than most of the table." The exact threshold is documented in one place and shown in the help text.

Example read: "Against players who fold a lot: bet ⅔ pot with Nothing when checked to."

Keep the maximum around 3 reads, so they're easy to reason about.

### Things to remove or merge

- Call threshold, aggression %, bluff %, and bet size % sliders, and the hidden 80% "strong hand" constant.
- "Hand strength against one random hand" as the basis for decisions. Keep it only as a display number, if it's labeled honestly.

---

## The event loop

```mermaid
flowchart LR
    L["Learn<br/>short visual lessons"] --> B["Build<br/>preflop grids + strategy chart + reads"]
    B --> T["Test vs house bots<br/>same table size as the final"]
    T --> B
    B --> S["Scrimmage every 10-15 min<br/>all teams' saved bots"]
    S --> R["Report<br/>cell heatmap, matchups, scouting, key hands"]
    R --> B
    S --> LOCK["Lock"] --> F["Final<br/>all teams, duplicate deals"] --> SHOW["Projector show<br/>odds line, live replay, results"]
```

- **Practice tables:** house bots fill the table up to the expected final size.
- **Scrimmages:** every team's latest saved bot plays every other team's, with duplicate deals: each deal is replayed with seats rotated, so every bot sees every hand from every seat.
- **Reports are private to each team:**
  - the cell heatmap (chips won or lost per cell, with ± ranges)
  - chips won and lost against each opponent
  - a scouting card per opponent, describing tendencies, never exact settings
  - the 3 costliest decisions as replays
- **"Test vs the room":** your current bot against the latest scrimmage field. This runs on the worker, so nobody's settings ever reach a browser.
- **Final:** the same format as scrimmages, with the game count picked by the stability test. Show the scrimmage ratings as a pre-show odds line, then play one featured game at human speed.

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js app<br/>builder, reports, replays, projector"] --> API["API routes<br/>auth, saves, lock, jobs"]
    API --> DB[("Postgres (Neon) or Redis<br/>teams, configs, jobs, results")]
    W["Sim worker (Node)<br/>same TypeScript engine"] --> DB
    API --> DB
    GM["/gm page<br/>fallback runner for the final"] --> API
```

- **Engine package:** move `lib/poker`, `lib/bot` and `lib/sim` to `packages/engine`. Add a lint rule so it can't import UI or server code.
- **Worker:** a small Node service (Railway, Render, or Fly) that runs scrimmages, room tests, and the final from a job table, and writes results only.
- **Fallback:** the `/gm` page can still run the final with the same engine if the worker is down.
- **Database:** Postgres is preferred for jobs and results. Keep Redis only on pay-as-you-go.
- **Required:** "Download all bots" and "Import bots" for moving to the backup laptop.
- **Lock:** a true snapshot. The final uses each team's newest version saved at or before the lock time.

---

## Testing (the core of this project)

| Layer | What it proves | Where |
|---|---|---|
| Unit | Hand categories, situations, and chart lookups follow the documented rules | `test/` |
| Property tests | Random games conserve chips, never go negative, always finish, and are deterministic | `test/` |
| Rules cross-check | The engine matches PokerKit apart from the documented house rules | `audit/crosscheck`, in CI |
| Skill tests | Goals 1-5 above, as scripts with pass and fail thresholds | `audit/skill/` (new) |
| Balance breaker | An agent searches (hill climbing, random restarts) for a chart that beats everything and reports any it finds | `audit/skill/breaker.ts` |
| API tests | Auth, lock, input validation, GM-only routes | `audit/e2e/api.mjs`, in CI |
| Browser end-to-end | Login, build, test, scrimmage report, lock, final, projector, at 1280x720 and 1600x900 | Playwright, in CI |
| Load test | 20 teams × 2 laptops polling and testing at once, against a preview deploy, with database usage watched | `audit/load/` |
| Beginner review | An agent acting as a first-time poker player walks every screen and lists every unclear word or step | Issue per finding |
| Human playtest | 2 short sessions with members who didn't build it, using a script of questions | `docs/playtest.md` |

**`npm run check`** runs typecheck, lint, unit and property tests, the cross-check, the fast skill tests and the API tests. The slow skill tests and load test run nightly or on demand.

---

## Agent roles

| Role | Does | Doesn't |
|---|---|---|
| Orchestrator | Turns this spec into issues and milestones, assigns them, tracks progress, writes a daily status note in `docs/status.md` | Write feature code |
| Builders (2-4) | Take one issue each, in the parallel lanes below | Touch another lane's files without an issue |
| Reviewer | Reviews every PR against the checklist below, runs it locally, and requests changes | Approve its own model's PRs |
| Balance breaker | Tries to break goals 1-5 and opens issues with evidence | Fix balance itself |
| Beginner reviewer | Reviews every UI and lesson PR for plain language and the design rules | Review code style |

**Parallel lanes**, so agents don't collide:
1. Engine and categories
2. Strategy model and house bots
3. Builder UI and glossary
4. Scrimmage, worker and database
5. Reports, replays and visuals
6. Lessons and help text
7. Tests and CI

---

## PR checklist (the reviewer uses this)

- [ ] Solves exactly one issue and links it
- [ ] Tests added or updated, and `npm run check` output pasted
- [ ] No raw percentage sliders. Every new term is in the glossary and used consistently
- [ ] Lessons, help text, `DecisionFlow`, and replay reasons still match what the bot does (CLAUDE.md rule)
- [ ] No single-letter names, no comment that apologizes for code, files stay short
- [ ] Engine changes are deterministic, and the cross-check still passes
- [ ] Decision record added for any design choice
- [ ] Screenshots for UI changes at 1280x720

---

## Milestones

| # | Milestone | Done when |
|---|---|---|
| 0 | Baseline and issues | Audit findings and spec items are filed as issues. The skill tests are written and run against the current version, with results recorded as the baseline to beat |
| 1 | Event-safety fixes | Audit Tier 1 is done: pay-as-you-go database, bot export and import, lock snapshot, self-hosted fonts, `parseRule` fix, 10-seat projector layout, plain-language reasons |
| 2 | Strategy model | Hand categories, situations, chart, reads and short-stack grid are in the engine, with house bots rebuilt with clear tendencies. Skill tests 1, 2 and 4 pass in simulation |
| 3 | Builder and lessons | Chart UI, glossary, rewritten lessons and help text. The beginner reviewer signs off |
| 4 | Scrimmages and reports | Worker, job table, scrimmage loop, private reports, room tests, visuals. Skill test 3 passes |
| 5 | Hardening | Final game count picked by the stability test. Load test, browser end-to-end and both playtests pass. Code frozen and tagged, and the backup laptop is tested offline |

---

## Decisions for Jerome and Mihika

Agents open these as `needs-decision` issues. Don't let agents decide them.

1. The event date, which decides whether Milestones 2-5 happen before it
2. The exact hand-category and bet-size definitions, after agents propose them with data
3. Scrimmage frequency and length
4. Whether house bots appear at all after the first scrimmage
5. Worker host and database choice
6. The final's time budget on the projector laptop
7. The visual style, including the pixel direction and face-card art (needs consent from anyone pictured)
