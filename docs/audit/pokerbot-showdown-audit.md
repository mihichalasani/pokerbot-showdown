# Pokerbot Showdown audit

Dec 7, 2026. Audited the `main` zip of `mihichalasani/pokerbot-showdown`: every engine, bot, sim, server and API file, the 8 lessons, and the help text. I ran the checks, an independent rules cross-check, simulation experiments, API attack tests and a full browser run.

## Verdict

The app is in much better shape than most event code. The poker engine is correct, the code is organized and tested, and the full flow works end to end in a real browser with no errors.

The real problems are the ones you felt:

1. **Test runs are mostly luck.** One 100-game test swings ±4.4 points for the same bot, while most setting changes only move the true win rate 1-3 points.
2. **The final can crown the wrong team.** With 10 realistic bots, two different seeds gave two different winners.
3. **Being good with numbers barely matters.** The bot's math shortcut makes pot odds misleading, and the if/then rules have no measurable effect.

There are also a few event-day risks that are cheap to fix: Redis quota, no way to move saved bots to the backup laptop, a font download at build time, and a lock that isn't a true snapshot.

## What to do, in order

### Tier 1: do before the event (small, low risk)

| # | Fix | Why | Effort |
|---|---|---|---|
| 1 | Put Upstash on pay-as-you-go (about $1 for the event), or poll less | Estimated 330-370k Redis commands on event day against a 500k/month free cap that already includes this month's dev and dry runs. Hitting the cap breaks saves mid-event | 5 min |
| 2 | Add "Download all bots" on `/gm` and an import on the laptop backup | The backup laptop starts with an empty memory store. If Vercel or Redis dies, every team's saved bot is gone | 1-2 h |
| 3 | Raise `FINAL_GAMES` from 2,000 to 20,000 | Winner changed between seeds (details below). 20k is about 30-60 s on the projector laptop with workers. Measure it there first | 10 min + a timing check |
| 4 | Test runs: 500 games split across workers, shown as "21% ± 2%" | Cuts the luck in a test from ±4.4 to about ±2 points, and the ± tells teams when a change is real | 2-3 h |
| 5 | Make the lock a snapshot: the final uses each team's newest version saved at or before `lockedAt` | Today the final takes whatever is newest when the GM clicks Run, so a save that lands during the lock request, or during an Extend, can slip in | 30 min |
| 6 | Self-host the two fonts with `next/font/local` | `next build` fetches Google Fonts. It fails offline, so the laptop backup can't be rebuilt on bad venue wifi | 30 min |
| 7 | Fix `parseRule` to build a fresh rule object | Junk fields inside a rule are saved as-is (I stored 50 KB of junk through the API) | 10 min |
| 8 | Change the default rule and lesson 8's example from "the raiser" to "the table", or explain "raiser" | "Raiser" means the last bettor *on this street*, so the example rule only fires when you face a bet and turns into a bluff-raise. It fires on 1.8% of decisions and does nothing measurable | 20 min |
| 9 | Projector at 10 seats: stop seat boxes overlapping, and make folded seats dim, not see-through | At 1280x720, boxes overlap each other and the table edge | 1 h |
| 10 | Reasons say "T7o" and "K4s", which the lessons never teach | The lessons use "K-4, same suit". Use that in replay reasons too | 20 min |

### Tier 2: if the event is a week or more out

- **Make the math matter** (biggest gameplay upgrade, details below). It needs a balance re-run and updates to the lessons, the `?` text and `DecisionFlow`, per CLAUDE.md.
- **Give house bots clear leaks** (add an "over-folder", sharpen the calling station) so bluff and rule choices produce visible gains in a test.
- **Add a "test vs the room" option** computed on the server: your bot against the latest saved bots of other teams, returning only results so nobody's settings reach a browser.
- **Commit the test tooling** I used here (attached) as `npm run crosscheck`, an API test, and a Playwright e2e.

### Tier 3: after the event

- Pixel restyle (see Style).
- Clean up the readability items under Code quality.

## 1. Engine correctness

I replayed random hands from the app's engine through [PokerKit](https://github.com/uoftcprg/pokerkit), an independent open-source poker rules library, and compared every final stack.

| Run | Hands | Identical | Differences |
|---|---|---|---|
| Hands with no forced all-ins from blinds or antes | 13,209 | 13,150 (99.6%) | 59, all odd-chip splits (who gets the leftover chip in a split pot, a house rule) |
| All hands, including blinds and antes that put players all-in | 19,119 | 16,697 | All traced to 3 deliberate rule choices, below |

The 3 differences are rule variants, and the app follows the common tournament rules in each:

- **A short big blind must still be called in full.** PokerKit only asks you to match what was actually posted.
- **A player all-in on the ante can only win what they matched from each player.** PokerKit lets them win every ante.
- **Raising when nobody can call more:** the app allows it and refunds the extra, PokerKit refuses it. The chips end up the same.

**Verdict: no engine bugs found.** The existing tests (64, including a 20,000-hand fuzz test) cover the right scenarios.

## 2. Simulations: why it feels like luck

All numbers are from the app's own code, against the 4 house bots (5 bots, so an average bot wins 20%).

**One test run is noisy.** Same starter bot, 30 different 100-game runs: average 21.7%, spread ±4.4 points, lowest 16%, highest 31%.

**Fixed test decks only help for tiny tweaks.** A 1-point change keeps 97-100 of the 100 games identical. A real change sends the games down different paths, so the luck comes back.

**Test vs truth.** "Truth" is 2,000 games (±0.9 points):

| Setting | One test run | Truth |
|---|---|---|
| solid: threshold 55, bluff 8, bet 75 | 33% | 24.9% |
| call threshold 55% | 33% | 23.8% |
| bluff 0% | 25% | 21.9% |
| bet size 120% | 22% | 21.4% |
| Loose style | 18% | 21.4% |
| aggression 90% all streets | 25% | 21.1% |
| short stack 20 BB | 22% | 21.1% |
| starter (Balanced) | 24% | 20.5% |
| short stack off | 22% | 20.3% |
| call threshold 20% | 18% | 19.8% |
| Picky style | 22% | 19.8% |
| bluff 35% | 22% | 18.9% |

Every sensible setting lands between 19% and 25%, while one test swings ±4.4 points. The rank agreement between test and truth is 0.62: right about the big moves, wrong about most others. A team that switches Balanced to Loose sees 24% drop to 18% and switches back, though Loose is actually slightly better.

**The final isn't stable at 2,000 games.** 10 realistic bots, 3 seeds:

| Seed | 1st | 2nd | 3rd | Starter finished |
|---|---|---|---|---|
| room-seed-1 | thr55 (265 wins) | loose+thr50 (258) | solid (253) | 4th |
| room-seed-2 | solid (264) | loose+thr50 (244) | thr55 (214) | 10th |
| room-seed-3 | solid (263) | loose+thr50 (233) | thr55 (228) | 5th |

A win count's luck is about ±13 at 2,000 games, so close bots swap places. 10x the games cuts that to about a third. Ranking by most wins is the right call; PLAN.md's case against average finish holds up.

**The if/then rules don't move results.** The builder's default rule ("raiser folds to bets > 60%: bluff +20%") fires on 1.8% of decisions and changes the win rate by +0.1 points. The same rule on "the table" fires 3.5% of the time, for +0.15 points. Both are within noise.

### Why the math doesn't matter much

The bot judges every hand as "how often it beats **one random hand**". It doesn't account for how many players are in the pot or that someone who bets usually has a strong hand. So "call when hand strength beats pot odds" compares the wrong numbers:

- A 30% hand against one random opponent is weak against an actual bettor.
- Against 4 opponents it's worse still.

Teams can't out-think that with math, so the call threshold ends up doing all the work. To make numbers win, in order of payoff:

1. **Hand strength against the number of players still in the hand,** dealing out N random hands instead of 1. One function change, and pot odds become honest.
2. **Separate "bet with good hands" from "call threshold".** Today one slider controls both (`configBot.ts:69` and `:81`).
3. **Expose the raise threshold.** It's a hidden 80% (`STRONG_HAND`).
4. **Tie bluffing to fold rates.** A bluff of size b into pot p needs folds b / (p + b) of the time, so offer "bluff when they fold more than X%". That makes lessons 6 and 8 real math, and gives rules a reason to exist.

## 3. Lessons

The lessons are accurate, short (21 minutes total), and visual. Each has a check whose answer is computed with the real engine, so a lesson can't drift from the game. They cover the same core topics, in the same order, as mainstream beginner guides like PokerNews (hand rankings, position, pot odds, betting) and The Poker Bank (position, starting hands, bluffing, betting, stack sizes).

| Lesson | Accurate | Notes |
|---|---|---|
| 1. How a hand works | Yes | Good check, computed with the real hand evaluator |
| 2. Position | Yes | Clear seat-group picture |
| 3. Starting hands | Yes | Matches the builder's groups and styles |
| 4. Hand strength and pot odds | Math yes, model no | Teaches "30% beats 20% pot odds, so call" using strength against one random hand. Fine for the bot, misleading for real poker. Add one line ("a bettor usually has better than a random hand") or fix the model as above |
| 5. Aggression and bluffing | Yes | Missing the break-even idea: how often a bluff has to work |
| 6. Bet sizing | Yes | Only the caller's side of the math. Add the bluffer's side, bet / (pot + bet) |
| 7. Short stacks | Yes | Good |
| 8. Reading stats | Partly | "The raiser" means something unusual here, and its example rule barely fires (Tier 1 #8) |

What's missing compared to those guides: counting outs, and thinking about what an opponent's bet says about their hand. Neither is needed in 20 minutes. For speed, the format is right: one picture and one check each. The biggest teaching win is item 1 in the math list, so the lesson's math and the game's math agree.

## 4. Production readiness

**Passed here:**

- Typecheck, lint, and all 64 tests.
- The production build, once fonts are stubbed. Without that it fails offline (Tier 1 #6).
- 19 API attack checks, 18 passed. Forged and swapped cookies are refused, wrong codes and the wrong GM key are refused, saves after the lock get a 423, teams can't read other configs, and the public event shows no join codes. The one failure is junk fields inside rules (Tier 1 #7).
- 8 browser checks in Chromium, all passed, with no console errors:
  - log in, pick a style, save
  - a 100-game test in about 4 s on a slow 2-core machine
  - the teammate banner on a second laptop
  - the builder locks
  - the GM runs the final and uploads it
  - the projector plays it
- The projector with 10 teams, at 1600x900 and 1280x720 (layout issue in Tier 1 #9).

**Risks to close:**

| Risk | Fix |
|---|---|
| Redis quota (Tier 1 #1) | `/api/event` costs 4 commands per poll. Builders poll every 5 s and config sync every 15 s, so 40 open laptops for 2.5 h is about 340k commands, plus the projector and GM |
| No config export for the backup laptop (Tier 1 #2) | Download all bots at lock time, regardless |
| Lock is a time check, not a snapshot (Tier 1 #5) | Filter by `savedAt <= lockedAt` in `/api/gm/configs` when locked |
| No load test | Before the event, run `npm run seed -- --teams 20` against a preview deploy with 40 tabs open, and watch Upstash's command counter |
| The final depends on the projector laptop | It's reproducible from the seed, so keep a second laptop able to run `/gm` |

**Test plan for "one shot":**

1. Commit the PokerKit cross-check, the API tests and the browser e2e (attached) and run them before every deploy.
2. Do a full dry run with 10 teams at projector resolution, timing the lessons, the build, and the final playback.
3. Freeze: tag the commit, then rebuild and run the laptop backup with wifi off.
4. Write a one-page runbook: who has the GM key, when to download all bots, how to switch to the backup, and what to say if a team's laptop dies.

## 5. Architecture: backend and frontend split

The split you want mostly exists already:

- `lib/poker`, `lib/bot` and `lib/sim` are pure TypeScript with no browser or server code. They run the same in Node, in tests, and in browser Web Workers.
- The API routes are thin, and all state goes through one module (`lib/server/store.ts`).

Moving the sim to a separate Python or FastAPI server would be a rewrite days before the event, for no gain at this size.

Two cheap ways to make the boundary firmer:

1. Move the engine into its own folder (for example `packages/engine`) with a lint rule that it can't import from `app/`, `components/` or `lib/server/`.
2. Add one server-side job: "test vs the room" (Tier 2). That's where running the sim on the server actually pays off, because results can be shared without exposing anyone's settings.

Bots already play each other: scrimmages run every 15 minutes during build with every saved bot, and teams see only their place. They're 200 games, so they're as noisy as a test run. Raise them to 1,000 if the projector laptop can handle it.

## 6. Code quality

Overall it's clean: small single-purpose files, named constants, comments that explain why, seeded randomness everywhere, validation on save, and a CLAUDE.md that keeps the lessons, help text and bot in step. These spots don't meet a "nobody has to guess" bar:

| Where | Issue |
|---|---|
| `lib/bot/config.ts:102` | `parseRule` returns the caller's object, so unknown fields are stored |
| `lib/bot/configBot.ts:69` and `:81` | "Call threshold" also decides when to bet good hands. The name hides half its job |
| `lib/bot/configBot.ts:16` and `:82` | "Aggression" is also the raise rate for hands over a hidden 80% (`STRONG_HAND`) |
| `lib/bot/rules.ts:39`, `components/builder/RulesEditor.tsx:10` | "Raiser" means the last bettor on this street, not the preflop raiser as in normal poker talk. The default rule depends on that |
| `lib/poker/strength.ts:5`, `lib/bot/configBot.ts:79` | Hand strength against one random hand feeds a pot-odds comparison that assumes real equity |
| `app/api/gm/configs/route.ts:12` | Returns the newest config whenever it's called, not the version at lock time |
| `lib/poker/stats.ts:86` | Winning back your own uncalled side pot counts as a showdown win, so the "showdowns won" number teams see runs slightly high |
| `app/layout.tsx:2` | Build-time font download |
| `lib/poker/hand.ts:55` and `:66`, single-letter names (`s`, `v`, `e`) in the bot and rules code | Dense one-line loops and short names. Correct, but slow to read |
| Most components | Inline `style={{...}}` everywhere. That makes a restyle touch every file. Move the styles to classes and theme tokens before any pixel restyle |

## 7. Style: pixel direction

The current "Robot Card Club" look is consistent and readable on a projector. A pixel restyle in the spirit of Balatro is very doable after Tier 1, but the art has to be original: no copying Balatro's cards, fonts or assets.

1. Move inline styles into classes and theme tokens (`app/globals.css` already has tokens at the top).
2. Use a pixel font for headings only (for example Pixelify Sans or Silkscreen) and keep a readable body font. Full pixel fonts are hard to read from the back of a room.
3. Pixel borders and shadows, plus `image-rendering: pixelated` for sprites.
4. Card faces as sprites: J, Q and K drawn as KTP members in the same style as your two pres figures, with the pres on the aces or kings. That's 3-4 portraits recolored per suit. Get each person's OK first.
5. Replace the robot faces with pixel bots in each team's color.

Effort: about a day of code plus the art time. Do it only if the event date leaves room after Tier 1.

## Attached tools

`pokerbot-audit-tools.zip` holds everything I ran, set up to sit in the repo as `audit/`:

- `crosscheck/`: the PokerKit replay
- `analysis/`: the noise, signal, final-stability and rule experiments
- `e2e/`: the API attack checks and the Playwright browser run

See its README to run them.
