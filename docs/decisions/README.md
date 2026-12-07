# Decision records

One decision per file: what we chose, why, and what it rules out. Read the relevant record before changing the code it describes. To change a decision, add a new record that supersedes the old one and update the old record's status; don't rewrite history.

v1 decisions (Nov 2026) are in the table in [`../PLAN.md`](../PLAN.md#decisions-so-far). New ones go here.

## Format

```
# NNNN. Title
**Status:** Proposed | Accepted | Superseded by NNNN · **Date:** YYYY-MM-DD
## Context      the problem and constraints
## Decision     what we chose
## Consequences what follows, including trade-offs
```

A record an agent writes for a question in the spec's "Decisions for Jerome and Mihika" stays **Proposed** until one of them accepts it in the PR.

Number files sequentially (`0002-short-title.md`) and add them to the index.

## Index

| # | Decision | Area |
|---|---|---|
| [0001](0001-agent-conventions.md) | Agents share one rules file, Conventional Commits and one PR template | conventions |
| [0002](0002-practice-win-rate-interval.md) | Practice win rates use a Wilson score interval | simulation |
| [0003](0003-lock-snapshot.md) | Saves pass a lock check inside Redis, so the final plays the last save committed before the lock | server |
| [0004](0004-chart-contract.md) | The builder and practice reports share a chart contract | strategy chart |
| [0005](0005-chart-classification.md) | Classify hands and betting situations for the strategy chart | strategy chart |
