# 0004. The builder and practice reports share a chart contract

**Status:** Accepted · **Date:** 2026-12-07, narrowed 2026-12-08

## Context

The builder needs to edit a chart before the strategy engine and practice reports are ready. The app still accepts existing v1 configs.

## Decision

A chart config is tagged `kind: "chart"` and holds the existing starting-hands grid, one action for each of the 15 post-flop squares (5 hand categories by 3 betting situations) and a short-stack limit of 10, 15 or 20 big blinds. The checked-to column offers Check and the bet sizes; the bet columns offer Fold, Call and the raise sizes. A practice result can include, per square, the chips won or lost, the decision count and confidence bounds.

For Wednesday (Jerome, Dec 8) the chart has no facing-a-raise grid, mixed choices, multiway toggle or reads. Those are on the after-the-event list.

## Consequences

The engine and UI can share types without depending on each other's code. Practice callers can continue to read the existing result fields. An interval can be absent for a cell with too little data.
