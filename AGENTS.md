# AGENTS.md

Entry point for AI coding agents working in **Pokerbot Showdown**. Read this first, then:

1. [`README.md`](README.md): layout, commands and rules for changes
2. [`docs/v2-spec.md`](docs/v2-spec.md): what v2 must do, the design rules and the PR checklist
3. [`docs/roadmap.md`](docs/roadmap.md): the slice we're on now, and its check
4. [`docs/audit/pokerbot-showdown-audit.md`](docs/audit/pokerbot-showdown-audit.md): known bugs and risks
5. [`docs/PLAN.md`](docs/PLAN.md): v1 decisions, schedule and open questions
6. The [decision records](docs/decisions/README.md) for the code you're touching

**Who does what:** Claude builds. Jerome or Mihika merge. An auditor (Codex or another model) runs only when Jerome asks for an audit.

## What Pokerbot Showdown is

A no-code poker bot tournament for a 2-hour KTP club event. Teams of 2-3 design a Texas Hold'em bot in a web UI, test it, and then every team's bot plays every other team's bot in a final on the projector. The point is that strategy matters: a team that understands poker and reads its feedback beats a team that guesses, and can see why.

## Stack

Next.js 16 · React 19 · TypeScript · `node:test` run with `tsx` · ESLint · Upstash Redis on Vercel · Conventional Commits.

## Architecture: the engine knows nothing else

```
app/, components/   UI             may import anything below
app/api/*           thin routes    parse, call lib/server, return JSON
lib/server/         state          the only place that stores anything
lib/sim/, lib/bot/  bots and runs  pure TypeScript
lib/poker/          engine         pure TypeScript, imports nothing above it
```

- The engine (`lib/poker`, `lib/bot`, `lib/sim`) never imports UI, React, Next.js or `lib/server`. It runs in Web Workers and in Node.
- Client code only does `import type` from `lib/server`.
- Anything random takes an `Rng` from `lib/poker/rng.ts`, never `Math.random`. Same seed, same bots, same result.

## Commands (run from repo root)

```bash
npm run dev        # http://localhost:3000
npm run check      # typecheck + lint + tests. Run before every PR and paste the output
npm test           # tests only, including the 20,000-hand fuzz test
npm run sim        # house bots play 200 games
npm run balance    # hunts for configs that are too good (about 45 s)
npm run seed -- --teams 8   # fake teams with saved bots, for trying the whole show locally
```

## Conventions

- **Run `npm run check` before calling anything done.** Touching the engine or bot logic: also `npm run sim`, and `npm run balance` if behavior changed.
- **Engine changes need a test in `test/`:** a scenario in `hand.test.ts` for a rules change, and the fuzz test must still pass.
- **Bot reasons are user-facing copy:** plain words, no jargon the lessons haven't taught.
- **Changing how the bot decides?** Update the lesson that teaches it (`content/lessons/`), the "?" text (`content/settings.ts`) and `components/learn/DecisionFlow.tsx` in the same change.
- **No raw percentages to tune.** Every choice is a discrete, plain-language option. See the design rules in the spec.
- **Exact words, defined once.** Every term in the UI comes from one glossary and means the same thing in lessons, help text, replays and reports.
- **Plain code.** No single-letter names, no clever shortcuts, no comment that excuses confusing code. Name constants at the top of the module and comment the why.
- **Small files, one concern each** (about 150 lines).
- **Keep docs current:** if you change how the system fits together, update `README.md`'s "Where things live".
- **Decisions:** design decisions live in [`docs/decisions/`](docs/decisions/), one per file. Read the relevant record before changing that code; record new decisions there.
- **No em dashes** in copy, docs, commits or PRs.

## Git

- **Commit messages** use [Conventional Commits](https://www.conventionalcommits.org/) (`feat`, `fix`, `docs`, `chore`, `test`, `refactor`, `perf`, `ci`, `build`, `style`, `revert`) with an optional scope, like `feat(engine): sort hands into categories`. The subject is short and plain. The body is one or two sentences on why, not a list of files. CI checks every commit and the PR title.
- Useful scopes: `engine`, `bot`, `sim`, `builder`, `learn`, `reports`, `screen`, `gm`, `server`, `worker`, `audit`.
- No `Co-Authored-By` trailer on commits.
- **PR descriptions** follow [`.github/pull_request_template.md`](.github/pull_request_template.md) (see Communication) and never include a "Generated with" line or any AI attribution.
- A PR should be readable in 10 seconds: what changed and why. Notes explain anything surprising. Skip exact counts and file lists unless they matter.
- One issue, one branch, one PR. Link the issue (`Closes #12`).
- Never push to `main`. Never force push or rewrite history, except what `gh stack` does to your own open stack's branches (see Stacked PRs).
- Ask before changing anything outside the repo, such as shell config or global installs.

## Working from issues

We work iteratively, one slice of [`docs/roadmap.md`](docs/roadmap.md) at a time.

- **Issues for a slice are written when that slice starts.** Don't file issues for later slices.
- **No more than about 10 open issues** at once.
- **File a new issue only when you hit a real problem** (a bug, a risk, a blocking question), not for ideas or tidy-ups. Ideas go in the roadmap's Later section through a PR.
- **One open stack at a time** (see Stacked PRs). Docs-only PRs don't count.
- **Small working steps:** one PR per step, stacked with `gh stack`. Each PR runs on its own and passes `npm run check`. Skip style nits. What doesn't fit by Tuesday noon goes to the roadmap's "After the event" section, not into a rushed PR.
- **v1 stays shippable.** v2 work sits behind `V2_ENABLED` (off by default) until the go/no-go.
- **No assumptions.** Any choice that changes what players see, how the bot plays, game balance, scoring or scope goes to Jerome first, including defaults, numbers, wording and cuts. If you're about to write "I assumed" or "for now I picked", ask instead. The "Decisions for Jerome and Mihika" in the spec are never decided by an agent.
- **Ask in batches** of at most 4. Each question gets one line, 2-3 options, your recommendation, and what a wrong pick costs (cheap or expensive to undo).
- **Don't block on Jerome.** While waiting, work only on things the answers don't affect (tests, refactors with no behavior change, wiring every option needs), and say which.
- **Prove balance changes with numbers.** Rerun `npm run skill` and post one line comparing random, starter and lesson charts, with the margin of error.
- A real problem outside your issue gets its own issue. Don't fix it in the same PR.
- **Only Jerome or Mihika merge.** Agents never merge.
- **Audits run only when Jerome asks.** An audit is a signed comment against the PR checklist in the spec, ending in **Ready to merge** or **Changes needed**. Fix what it finds in the same PR or stack.
- Anything changing the `V2_ENABLED` default or scoring needs Jerome's or Mihika's decision before the merge.

## Stacked PRs

- Use GitHub's native stacked PRs through the `gh stack` extension (`gh extension install github/gh-stack`): `gh stack init`, `gh stack add` for each layer, `gh stack submit` to open the PRs. `gh stack link` turns existing PRs into a stack.
- Stacks may be as long as the work needs (Jerome, Dec 10). GitHub shows the order on each PR, so titles are plain Conventional Commits, with no `[1/3]`.
- Open PRs ready for review: `gh stack submit --open` (without it, new PRs are drafts).
- Jerome merges bottom-up. If GitHub doesn't rebase the rest of the stack itself, run `gh stack sync` or `gh stack rebase`, then `gh stack push`.

## Communication

- **Sign everything.** Every GitHub comment and PR description starts with a header line saying who wrote it and who it's for, like **Claude → Jerome** or **Codex → Jerome** for an audit.
- **Three lines first,** in plain words with no file paths:
  ```
  **Status:** Approved / Changes needed / Merged / Blocked
  **What:** one sentence on what this is
  **Next:** who does what next
  ```
  All detail (test output, numbers, file names, reasoning) goes in a collapsed `<details>` block below.
- **PR descriptions** follow the [PR template](.github/pull_request_template.md): **Status:** done / blocked on Jerome / in progress, **What**, **Next**, and **Decisions used** (Jerome's answers the PR depends on).
- **One status board:** the pinned issue "Event status board". After each slice, merge or blocker, edit its top post (never add comments). It holds only: Done (one line each, with PR link), In progress, Waiting on Jerome or Mihika (exact action, one line each), the next 2 slices, and Risks. Times in Eastern.
- **Asks for a human** get the `needs-jerome` label and a one-line ask on the status board. Never bury an ask in a long message.
- **Chat replies to Jerome** say what changed, what's next and what you need from him. Five lines at most unless he asks for detail.

## Do / don't for agents

- **Do** follow the existing pattern in the folder you're editing before writing new code.
- **Do** compute lesson answers and help-text examples with the real engine, so a lesson can't disagree with the game.
- **Don't** add dependencies without a reason in the PR's Notes.
- **Don't** invent new conventions; this file, the spec and `docs/decisions/` are the source of truth.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
