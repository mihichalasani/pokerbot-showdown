# 0001. Agents share one rules file, Conventional Commits and one PR template

**Status:** Accepted · **Date:** 2026-12-07

## Context
v2 is built by Claude Code and Codex agents working in parallel, each reviewing the other's PRs. Claude reads `CLAUDE.md` and Codex reads `AGENTS.md`, so rules kept in one file would drift from the other. The repo had no CI, no PR template and no commit format. The Foresight repo already has conventions that worked for the same kind of setup.

## Decision
Copy Foresight's conventions:
- `AGENTS.md` holds every rule. `CLAUDE.md` only imports it.
- Conventional Commits, checked in CI for every commit and the PR title, and locally by an optional pre-commit hook.
- One PR template: What, Why, How to check, Notes, plus the reviewer checklist from `docs/v2-spec.md`.
- Design decisions are numbered records in `docs/decisions/`.
- No AI attribution on commits or PRs.

CI also runs `npm run check` and `npm run build` on every PR.

## Consequences
- Commits before this one don't follow the format; the lint only checks commits inside a PR.
- Branch protection (PRs only, 1 review, CI required) needs the repo owner to turn it on.
- As `npm run check` grows (cross-check, skill tests, API tests), CI picks it up without changes. The PokerKit cross-check will need a Python step added to the `check` job.
