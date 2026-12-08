# 0005. Classify hands and betting situations for the strategy chart

**Status:** Accepted · **Date:** 2026-12-08

## Context

The chart needs one hand category and one betting situation for each postflop decision. [Issue #24](https://github.com/mihichalasani/pokerbot-showdown/issues/24) records the sample distributions. Jerome approved the proposal on Dec 8, and chose a chart with three betting columns instead of four.

## Decision

Use the first matching category.

| Category | Rule |
| --- | --- |
| Monster | The best hand is two pair or better and the hole cards improve its category or the ranks defining the made hand. Kickers alone do not count. |
| Strong | A pocket pair above the board, or a hole card matching the highest board rank with a queen, king or ace kicker. |
| Medium | Top pair with a lower kicker, a pocket pair below the highest board rank, or a hole card matching a distinct board rank between the highest and lowest. |
| Draw | On the flop or turn, four cards of a suit including a hole card, or four consecutive ranks with two possible endpoints and a rank supplied by a hole card. Ace can complete 2-3-4-5 or 10-J-Q-K. |
| Nothing | All other hands, including bottom pair without a qualifying draw. |

When the player owes no chips, use Checked to you. Otherwise compare the first bet on this street with the pot immediately before it: half that pot or less is a small bet, anything larger is a big bet. Any raise over the first bet uses the big-bet column, whatever its size, even a short all-in that doesn't reopen betting.

Size a bet as the action's share of the current pot. For a raise, match the outstanding bet first and raise by the same share of the pot including the call. Round to whole chips and apply the engine's legal-action limits.

## Consequences

Later calls leave the first bet in its original cell. Shared board strength and kicker-only changes do not count as a monster. The existing evaluator and betting rules continue to determine gameplay and payouts.
