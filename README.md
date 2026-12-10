# Pokerbot Showdown

A no-code poker bot tournament for a KTP Tech Dev event (week of Dec 7, 2026). Teams of 2 tune one shared
bot engine through the site, test it against house bots, then every bot plays a ranked final on the projector.

Plan, decisions and schedule: [docs/PLAN.md](docs/PLAN.md)

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine, bot and tournament tests, including a 20,000-hand fuzz test
npm run sim        # house bots play 200 games: standings, hands per game, speed vs budget
npm run balance    # hunts for configs that are too good (about 45 s)
npm run structure  # compares ante and blind structures against a fold-everything bot (about 80 s)
npm run seed -- --teams 8   # adds fake teams with saved bots to a running server (dry runs, load tests)
GM_KEY=... npx tsx scripts/add-teams.ts --roster roster.json --url <site>   # adds the real teams (roster kept out of the repo) and prints join codes
npm run check      # tsc + lint + tests, run before every commit
```

## Pages

- `/` join code login (logged-in teams go straight to `/build`)
- `/learn` 8 optional lessons for people new to poker, each ending with a quick check. Nothing is locked behind them
- `/build` the builder, test runs, coach notes and hand replays
- `/gm` the game master console: phases and build clock, lock, scrimmages, the final, roster and join codes (dev key: `gm`)
- `/screen` the projector: welcome, build countdown with scrimmages every 15 minutes, lock, the final's playback, the podium (needs the GM key)

To try the whole show locally: `npm run dev`, then `npm run seed -- --teams 8` to add fake teams with saved bots, then open `/gm` and `/screen` side by side.

## Environment (production)

| Variable | What |
| --- | --- |
| `SESSION_SECRET` | Signs team login cookies. Any long random string |
| `GM_KEY` | The game master key for `/gm` |
| `V2_ENABLED` | `true` turns on v2 (strategy charts) for the whole app. Anything else, or unset, keeps v1. Changing it on Vercel needs a redeploy; on the backup laptop, set it in `.env.production.local` and restart |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `_TOKEN`) | Upstash Redis, set by Vercel's integration. Without it, state lives in memory: fine on one laptop, lost on restart. On Vercel the app refuses to run without it |

## Deploying

Live at https://pokerbot-showdown.vercel.app (Vercel project `pokerbot-showdown`, Hobby plan).

- **Deploys only happen from a laptop:** `vercel deploy --prod`. The project has no Git integration, so pushing to GitHub doesn't change the live site. That is the deploy freeze: don't run it the day before the event.
- **Production env** holds `SESSION_SECRET` and `GM_KEY` (both secret), plus the Upstash Redis database `pokerbot-showdown-redis` (free plan, `iad1`, from the project's Storage tab). Redis is connected to Production only, so `npm run dev` never touches live data.
- **The GM key** is in `.env.production.local`, which git and `.vercelignore` both leave out. Vercel stores it as a Secret and never shows it again, so that file is the only copy: keep it in a password manager too. Lost it? Set a new one with `vercel env rm GM_KEY production`, then `vercel env add GM_KEY production --sensitive`, then `vercel deploy --prod`.
- **Laptop backup:** `npm run build && npm start` on one laptop. It reads `.env.production.local` (same GM key) and keeps state in memory.

## Where things live

| Path | Concern |
| --- | --- |
| `lib/poker/` | The engine. Cards, seeded RNG, hand evaluator, hand strength, betting rules (`hand.ts`), side pots (`pots.ts`), stats, tournaments, results grouped by a decision's tag (`tagTally.ts`). Pure TypeScript, no DOM, so it runs in Web Workers and Node |
| `lib/poker/blinds.ts` | Starting stack and blind schedule. Change these to make games longer or shorter |
| `lib/bot/` | `ConfigBot` (`configBot.ts`), the config format and validation (`config.ts`), the 9 starting-hand groups the builder shows (`groups.ts`), the Picky/Balanced/Loose styles that set every seat at once (`styles.ts`), if/then rules, range helpers, the 4 house bots. v2: the chart bot (`chartBot.ts`), how hands and bets map to a chart square (`chartCategory.ts`, `chartSituation.ts`), the chart format and validation (`chartConfig.ts`, `chartParse.ts`), the starter and lesson charts, `teamConfig.ts` (either kind of saved bot, checked by the V2_ENABLED switch) and `teamBot.ts`, which picks the v1 or v2 bot for a saved config |
| `lib/sim/` | A series of tournaments with seats shuffled each game (`series.ts`), game counts (`formats.ts`), a team's test run and coach notes, what each chart square won or lost (`chartCellStats.ts`), and the Web Worker that runs tests in the browser |
| `lib/server/` | The only place state is stored (`store.ts`), teams and join codes, config versions, login cookies and the GM key. `backup.ts` writes and restores the GM's backup file; an import is one Redis transaction (`transaction` in `store.ts`), so it lands whole or not at all. `snapshot.ts` keeps what `/api/event` returns in one key, so each poll is one Redis command; every GM write route refreshes it. `gmAction.ts` runs GM event actions and refuses one that reopens saving after the lock unless the GM confirmed. Client code only does `import type` from here |
| `lib/client/` | Fetch helper, config save/teammate sync hook, test-run hook |
| `content/settings.ts` | The "?" text for every setting. Keep it in step with `configBot.ts` |
| `lib/lessons.ts`, `content/lessons/`, `components/learn/` | Lesson titles and the settings each explains; each lesson's body and check; lesson visuals (mini table, calculators). Checks compute their answers with the real engine |
| `components/builder/`, `components/test/` | The builder and the test results, one piece per file |
| `lib/event.ts` | Phases, the build clock, the lock and scrimmage timing, shared by server and browser |
| `lib/finalTotals.ts` | The final's running totals every 100 games, which the leaderboard counts up through and the results screen ranks by. Stored instead of every game's place, so the final stays small |
| `lib/sim/pool.ts`, `lib/client/usePool.ts` | Scrimmages and the final split across Web Workers (same result as one long run) |
| `lib/replay/frames.ts`, `components/table/`, `components/screen/` | Hand logs turned into playback frames, the table, and the projector views |
| `scripts/` | `sim`, `balance`, `skill` (lesson charts vs 200 random charts) and `gen-preflop` (regenerates `lib/bot/preflopEquity.ts`) |
| `test/` | `node:test` suites, run with `tsx` |
| `app/`, `components/` | Next.js UI. Theme tokens at the top of `app/globals.css` |

## Rules for changes

- **Same seed in, same result out.** Anything random takes an `Rng` from `lib/poker/rng.ts`, never `Math.random`.
- **The engine never trusts a bot.** `runTournament` passes every action through `normalize()`, and a bot that throws just folds.
- **Every bot action has a reason** in plain words. Replays and the projector show it.
- Keep files small and single purpose. Name constants at the top of the module and comment the why.
- No em dashes in copy or docs.
