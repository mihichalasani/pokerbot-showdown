# Poker Bot Showdown: build plan

Draft, Nov 24 2026. Builds on the original [Poker Tech Dev Plan](https://app.notion.com/p/Poker-Tech-Dev-Plan-41aa6e10e25e80fcbedbd104c23bd9af)
(event flow, settings, lessons). This doc covers how to build it in time for the event.

- **Event:** week of Dec 7 (exact day and room still open)
- **Builders:** one dev plus Claude
- **Format:** teams of 2, about 2 hours: kickoff, learn, build and test, lock, final on the projector

## Status

**M1 (engine + ConfigBot) done Nov 24.** 34 tests pass, including a 20,000-hand fuzz test. What we learned:

- **Speed is far under budget.** 26 us per decision, 10 ms per 8-bot tournament, a 500-game final in about 5 s on one thread. So test runs can be 100 games instead of 20 (less luck in a team's results), and the final can be 2,000 games.
- **Games average 68 hands** with the current blinds (1,500 chips, levels every 10 hands). At human speed that is roughly 15-20 minutes of playback. Tune in the dry run via `lib/poker/blinds.ts`.
- **Average finish rewards hiding.** `npm run balance` found that a bot playing only the top 3% of hands finishes 2nd half the time but wins 1-2% of games, and that is enough to top the standings by average finish, and by 10/6/4/3/2/1 points too. Ranking by most wins puts it last. After the antes test below, we switched the final to most wins (open question 6).
- **Antes don't fix it** (`npm run structure`, 600 games per field). The engine supports antes now (off by default). With antes of 10%, 20% or even 50% of the big blind, from level 4 or from the start, and with faster blinds, the fold-everything bot still finishes #1 in both test fields. Antes and blinds cost everyone, and the bots that play hands still knock each other out faster than the antes drain the folder.
- **Teams would find it on their own.** In a test run against the house bots, the fold-everything bot already gets the best average finish (2.35, vs 2.47 for a solid config and 2.71 for the starter), so tuning toward "fold more" looks like progress. It doesn't wear off when copied either: with 4 copies in an 8-bot field, the copies take 1st through 4th. Under average finish, the final could end up as bots folding on the projector.

**M2 (builder + tests) done Nov 24.** Checked end to end in the browser:

- `/gm` adds teams and shows join codes (with a print view for code slips) and who has saved.
- A team logs in with its code, picks its starting hands (first a paintable 13x13 grid, since replaced by hand groups; see Decisions), moves the sliders, writes if/then rules, and saves. Every save is a version.
- If a teammate saves on another laptop, a banner offers to load their version within 15 seconds.
- "Run 100 games" saves first, then plays in a Web Worker in about a second: win rate as the headline, stat tiles, finish places, coach notes, a sample game's chip chart, its worst hands, and a replay of any hand with every bot's reasons.
- Left for later: lesson gating (M4, with the lessons), the visual table replay (M3, shared with the projector), phases and the lock (M3).

**M3 (the show) done Nov 24.** Run end to end in the browser with 8 seeded teams (`npm run seed`):

- `/gm` moves the event through Setup, Lessons, Build (with a clock), Locked, The final and Results. +5 min reopens building after the lock; Reset clears the clock, scrimmages and the final but keeps teams.
- The server refuses saves once locked (423), whether the clock ran out or the GM locked early. The builder shows the clock, freezes when locked, and shows the team's last scrimmage place.
- Scrimmages (200 games, split across workers, about 2 s) run from `/gm` or by themselves on `/screen` every 15 minutes of build time.
- The final runs 2,000 games across workers in about 3 s, then replays the game whose length is closest to the median (game 1 was 155 hands; the typical one was 79) and uploads it. The same seed reproduced the same standings.
- `/screen` plays the featured game on the table with every card, bet and reason, fitted to a target length (18 minutes by default, changeable on screen), while the leaderboard counts up to 2,000 games. Space pauses, arrows jump hands, 1/2/4 set the speed. Then a podium.
- Not checked live: the automatic 15-minute scrimmage (its timing logic is unit tested), and the confirm dialogs on Lock and Reset (the same actions were sent through the API).
- Still to do: two tables for more than 10 teams (cut list item 2), lessons and lesson gating (M4).

**M4 (lessons) done Nov 24.** Checked in the browser with a seeded team:

- 8 lessons at `/learn`, 21 minutes in all, each with visuals (hand steps, hand rankings, a seat-group table, the hand groups, a decision diagram, pot odds and bet size calculators, the blind schedule) and one check.
- Checks that depend on poker math compute their answers with the real engine (hand evaluator, seat groups, equity table, house bots), so a lesson can't disagree with the game.
- Lessons are optional (changed Nov 24, see Decisions): every setting is open from the start, passing a check just adds a check mark, and each setting's `?` links to the lesson that explains it. Teams log straight into the builder, which mentions the lessons until they've done one. The first version locked settings behind lessons; that was removed.
- The help text and coach notes were already in from M2.

**Deployed Dec 6** to https://pokerbot-showdown.vercel.app with Upstash Redis (free, `iad1`). Smoke-tested live through the API: GM adds a team, the team logs in and saves, the GM sees the save, the team is deleted. See the README's Deploying section.

## Decisions so far

| Question | Decision | Why |
| --- | --- | --- |
| How teams build | No code. Every team tunes the same bot engine (`ConfigBot`) through the UI | Non-CS people can compete, and nobody can one-shot it with AI |
| Getting in | A GM enters the roster on `/gm`. Each team gets a short join code | Same idea as the escape room roster. No accounts or emails |
| Testing | Unlimited tests vs 4 house bots. Every ~15 min all saved bots play a scrimmage, standings go on the projector | Teams see how they do against real opponents without seeing anyone's settings |
| Winner | After lock, simulate 2,000 tournaments from a seed picked live in the room. Most wins takes it, ties go to the better average finish. The projector plays one featured tournament while the leaderboard fills in | One tournament is too luck-heavy to pick a winner from, but the live show stays. Average finish rewards a bot that folds nearly everything (open question 6) |
| Stack | Next.js 16 + TypeScript on Vercel, Upstash Redis for state (same as the escape room) | One language, a known deploy, no VPS |
| Where sims run | In the browser, in Web Workers. Tests on each team's laptop. Scrimmages and the final on the projector laptop | 20 teams testing at once costs the server nothing. No job queue, no load test |
| Starting hands | First one question: Picky, Balanced or Loose, which sets all four seats (stricter early, looser late; Balanced is the starter bot). A meter says how often the bot plays ("about 1 in 6 hands") and warns under 10% or over 45%, the same limits as the coach notes. "Deal another hand" shows what the bot does with a random hand from each seat. Fine-tuning is folded away: 9 hand-type groups, strongest first, each set to Raise, Call or Fold per seat. Underneath, a group still sets each of its hands, so the bot and saved configs didn't change | The 13x13 range chart was hard to read for people new to poker, and 36 group choices (4 seats x 9 groups) was still a lot to start with. Groups were the pick of three mockups (canvas page "Range grid options"); the style picker was mocked up in chat Dec 2. In 400-game test runs all three styles win 18-21% of games against the house bots, so none is a trap |
| Lessons | Optional, for people new to poker. Nothing in the builder is locked behind them | Teams who know poker shouldn't have to sit through lessons to build |
| Look | "Robot Card Club": thick ink outlines, hard shadows, a robot face per bot, KTP blue `#234B89` with tomato and sunflower accents. Bricolage Grotesque headings, DM Sans body. Mockups: [UI directions canvas](https://claude.ai/artifact/TDUdQ59XtQwvpxce548ELK), row C | The most approachable for a mixed crowd, and its high contrast reads well on a projector |

### What changed from the original dev plan

- PokerKit, FastAPI, RQ, Postgres and the VPS are replaced by a TypeScript engine plus Redis on Vercel.
- The projector does not need a websocket. It loads the saved hand log and plays it in the page.
- The single live tournament becomes the featured game of a ranked many-game final.

## The event on the site

The GM moves the event through phases. The server owns the phase and the lock time, the browser only displays them.

| Phase | Length | What happens |
| --- | --- | --- |
| Setup | before doors | GM adds teams, hands out join codes |
| Learn | ~20 min | 8 short optional lessons for people new to poker. Teams who know poker can start building |
| Build | ~60 min | Builder plus unlimited tests. Scrimmage every ~15 min on `/screen` |
| Locked | instant | Server refuses saves. Each team's latest saved version is frozen |
| Final | ~20 min | Seed picked in the room, GM runs the final (under a minute), projector plays the featured tournament while standings count up to 2,000 games |
| Results | ~5-10 min | Podium, top teams explain their bots |

## Pages

| Route | Who | What |
| --- | --- | --- |
| `/` | teams | Join code login, then home: phase, countdown, lesson progress, last scrimmage place |
| `/learn/[n]` | teams | One lesson: example hand or diagram, then one interactive check |
| `/build` | teams | Builder on the left (starting-hand style, then optional groups by seat, sliders, rules), test runner and results on the right |
| `/screen` | projector | Changes with the phase: countdown, scrimmage standings, final playback, podium |
| `/gm` | game masters | Roster and codes, phase and timer controls, lock, run scrimmage, enter seed, run final |

## Code layout

```
lib/poker/       engine: cards, seeded RNG, hand evaluator, betting, side pots, tournaments (pure TS, no DOM)
lib/bot/         ConfigBot, config schema, rules parser, opponent stats, house bot presets
lib/sim/         test runs, scrimmages, the final, coach notes, worker entry and worker pool
lib/server/      store (Redis or memory), auth (team cookie, GM key), phases, config versions
app/api/*        thin handlers: parse, call lib/server, return JSON
components/      one UI piece per file
content/         lessons, help text for every setting, coach note rules
scripts/         sim CLI, balance check, smoke tests
```

Same conventions as the escape room: thin API routes, one store module, files under ~150 lines, no em dashes in copy.

## The engine (`lib/poker`)

- **Seeded RNG** so every deck, test and final can be replayed exactly.
- **7-card hand evaluator**, bitmask based. Target: over 1M evaluations per second in Node.
- **No-limit Hold'em rules:** blinds, min-raise (a raise must be at least the last raise), short all-ins that don't reopen betting, side pots, odd chips, showdown order.
- **Tournaments:** blinds rise by hand count, not by clock, so a simulated game and its playback match. Players finish in elimination order (ties go to the bigger stack at the start of that hand).
- **Two tables to a final table** only if there are more than 10 teams. Skip until headcount says we need it.
- **Tests:** evaluator against known hands, side pot scenarios, and a fuzz test that plays 100k random-action hands and checks chips are conserved and every action was legal.
- Nice to have: cross-check 10k hands against PokerKit with a small Python script.

## How a bot decides (`lib/bot`)

The config is JSON, validated with a schema on save. One function turns (config, game state, opponent stats, RNG) into an action plus a **reason** the replay can show, like "Called: hand strength 41% beat call threshold 35% and pot odds 25%".

| Situation | Logic |
| --- | --- |
| Short stack | Below `short_stack_bb`: all-in with hands in that seat's range, fold the rest |
| Preflop | Look up what the team chose for this hand from this seat: Raise, Call or Fold (set per hand group in the builder). Raise hands re-raise once facing a raise, Call hands call one raise, the rest fold |
| Postflop, facing a bet | Call if hand strength beats both the call threshold and the pot odds. Raise with probability = aggression for that street if strong, or bluff-raise at the bluff frequency |
| Postflop, checked to | Bet with probability = aggression when strong, bluff at the bluff frequency when weak. Size = pot x bet size |
| Rules | Up to 5 if/then rules on opponent stats (VPIP, PFR, aggression, fold to bet). Structured JSON, parsed and validated, never `eval` |

- **Hand strength** = how often your hand beats one random hand if the board runs out. Monte Carlo with a seeded RNG, cached per street so each player computes it once per street. Lesson 4 explains it.
- **House bots** are just 4 preset configs (tight, loose, maniac, calling station). They double as starter templates in the builder.
- **Performance budget**, measured with the sim CLI at the end of M1: a decision under 0.5 ms, a 10-bot tournament under 200 ms, a test run under 3 s, the 2,000-game final under 60 s on a laptop. If it's slow, lower the Monte Carlo samples or the game count.

## Tests, scrimmages and the final (`lib/sim`)

Game counts live in `lib/sim/formats.ts`. Every series ranks by most wins.

**Test run.** Runs in a Web Worker on the team's laptop. Plays 100 seeded tournaments against the house bots the team picks, rotating seats so luck evens out (about 1 s). Running a test saves a config version first. Shows:
- win rate as the headline number (it's what the final scores, so teams tune toward the right thing), then average finish and a chip graph for one game
- VPIP, PFR, aggression, showdown win rate, fold to bet
- coach notes from simple rules ("you fold 88% of hands, the blinds are eating you")
- a hand list with replays and the reason for every action

**Scrimmage.** Every ~15 min during build, or when the GM clicks. The projector laptop loads every team's latest saved config, plays 200 tournaments, and saves standings. Teams see their place, never anyone else's settings. Teams with nothing saved yet are left out.

**Final.**
1. Build time ends and the server locks configs (the GM can also lock early or extend).
2. Someone in the room picks the seed. The GM enters it on `/gm`.
3. The projector laptop runs 2,000 tournaments in a worker pool (about 6 s) and uploads the standings, the featured tournament's hand log, the seed, a hash of every config and the engine version. Same inputs give the same result, so anyone can re-run it to check.
4. `/screen` plays the featured tournament at human speed with every hole card shown (TV style), pot odds and the reason for each action, and pause and speed on the keyboard. Playback speed adapts so the featured game fills a target time (start at 18 minutes, tune in the dry run), since games run anywhere from about 40 to 110 hands. A counter goes from 0 to 2,000 games and the leaderboard updates with it, so the final order lands at the end of the show.
5. Podium. Most wins takes it, ties go to the better average finish.

## Data (Redis keys)

| Key | Holds |
| --- | --- |
| `event` | phase, build end time, locked flag, seed |
| `teams` | id to name, members, join code |
| `config:{team}` | saved versions (number, time, JSON), capped at 50 |
| `progress:{team}` | lessons finished |
| `scrimmage:{n}` | standings |
| `final` | seed, config hashes, engine version, standings, per-team stats |
| `final:hands:{i}` | featured tournament hand log in chunks (Upstash requests cap at 1 MB) |

With no Redis env vars set, the store falls back to memory, which is also the laptop backup.

## Learning content (`content/`)

The 8 lessons from the dev plan, about 2-3 minutes each: one diagram or example hand, then one interactive check. **Optional:** they're for people new to poker. Every setting is open from the start, and each setting's `?` links to the lesson that explains it.

| Lesson | Explains |
| --- | --- |
| 1. How a hand works | the basics: blinds, streets, showdown, hand rankings |
| 2. Position | seat tabs for starting hands |
| 3. Starting hands | the style picker, the 9 hand groups and Raise, Call or Fold |
| 4. Equity and pot odds | call threshold |
| 5. Aggression and bluffing | aggression per street, bluff frequency |
| 6. Bet sizing | bet size |
| 7. Short stacks | short-stack mode |
| 8. Reading stats | if/then rules |

Plus a `?` on every setting (what it does, the tradeoff, an example hand) and about 15 coach note rules.

## Schedule

Working backward from the week of Dec 7. If you're away over Thanksgiving, M1 slides and the cut list below kicks in earlier.

| Dates | Milestone | Done when |
| --- | --- | --- |
| Tue Nov 24 | Plan and UI direction | done: this doc, Robot Card Club picked |
| ~~Wed Nov 25 to Sun Nov 29~~ Tue Nov 24 | **M1 Engine + ConfigBot** | done: sim CLI, fuzz test, performance measured, first balance check run |
| ~~Mon Nov 30 to Tue Dec 1~~ Tue Nov 24 | **M2 Builder + tests** | done: a team logs in, picks starting hands, moves sliders, runs a test and sees stats and coach notes |
| ~~Wed Dec 2 to Thu Dec 3~~ Tue Nov 24 | **M3 Show** | done: `/gm`, phases, lock, scrimmage, final and `/screen` playback all work end to end with fake teams |
| ~~Wed Dec 2 to Fri Dec 4~~ Tue Nov 24 | **M4 Content** | done: 8 optional lessons with checks, help text, coach notes |
| Fri Dec 4 or Sat Dec 5 | **Dry run** with 3-4 people | lesson and build timing, difficulty and final length tuned |
| Sun Dec 6 to event day | Fixes and freeze | runbook written, laptop backup tested, deploy frozen the day before |

### Cut list if we fall behind (cut from the top)

1. If/then rules (ship 3 fixed rule templates instead, or skip)
2. Two-table format (fine if there are 10 teams or fewer)
3. Reasons in replays (plain replays instead)
4. Interactive checks in lessons (static lessons)
5. Automatic scrimmages (GM-triggered only)

Never cut: engine correctness, builder, tests vs house bots, the lock, the final with projector playback, the laptop backup.

## Risks

| Risk | Plan |
| --- | --- |
| Engine bugs (side pots, min-raise) | Scenario tests, fuzz test with chip conservation, optional PokerKit cross-check |
| One config beats everything (say, always all-in) | Balance script before the dry run: random search over configs vs the house bots and each other. Tune starting stack, blind schedule and house bots |
| A team folds almost everything to game the scoring | Handled by scoring on most wins, where folding finishes last. Antes and faster blinds were tested and don't help on their own. `npm run balance` re-checks this |
| The final is too slow to simulate | Measured at the end of M1. Lower the game count or Monte Carlo samples |
| Teammates overwrite each other | Every save is a version. Show "your teammate saved v7" by polling. Latest save wins |
| Venue wifi or Vercel goes down | Laptop backup with the in-memory store, plus a phone hotspot (campus wifi may block laptop-to-laptop traffic) |
| Upstash size limits | Hand logs in chunks under 1 MB |

## Still open (none of these block starting)

1. Exact date, room and rough headcount (the two-table format only matters above 10 teams)
2. Odd number of people: allow a solo team or a team of 3? Default: allow 1 to 3, with 2 as the standard
3. Name: "Pokerbot Showdown" for now
4. Prizes
5. ~~Raise/Call paints~~ Decided: each hand group is set to Raise, Call or Fold per seat (see Decisions)
6. ~~Scoring~~ **Decided Nov 24: most wins over 2,000 games, ties to the better average finish.** We first kept average finish, then the antes test found no structure that stops a fold-everything bot from winning under it (see Status). Measured on 1,000-game fields with an "ultra nit" bot:

   | Scoring | Nit's rank | Note |
   | --- | --- | --- |
   | Average finish | 1st in both fields | the exploit wins |
   | Points 10/6/4/3/2/1 | 1st or 2nd | still wins in a realistic field |
   | Points 10/5/2/1 | 3rd | close |
   | Most wins (tiebreak: average finish) | last | stable across seeds at 2,000 games; only near-identical configs swap |

   `runSeries` supports all three (`scoring` option, default `"wins"`), so switching later is one setting.
