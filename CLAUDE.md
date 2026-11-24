# Pokerbot Showdown

Read [README.md](README.md) (layout and rules for changes) and [docs/PLAN.md](docs/PLAN.md) (decisions, schedule, open questions) first.

- Run `npm run check` before calling anything done. Touching the engine or bot logic: also `npm run sim`, and `npm run balance` if behavior changed.
- Engine changes need a test in `test/`: a scenario in `hand.test.ts` for a rules change, and the fuzz test must still pass.
- Bot reasons are user-facing copy: plain words, no jargon the lessons haven't taught, no em dashes.
- Changing how the bot decides? Update the lesson that teaches it (`content/lessons/`), the "?" text (`content/settings.ts`) and `components/learn/DecisionFlow.tsx` in the same change.
