# 0004. The builder and practice reports share a chart contract

**Status:** Accepted · **Date:** 2026-12-07

## Context

The builder needs to edit a chart before the strategy engine and practice reports are ready. The app still accepts existing v1 configs.

## Decision

Use a tagged chart config with the existing seat and starting-hand group IDs. Represent an even mix as a pair of discrete actions. Give each result cell an address made of the same grid and row keys the builder uses, or its read's index in the chart. A practice result can include per-cell totals, decision counts, and confidence bounds in chips per decision.

## Consequences

The engine and UI can share types without depending on each other's code. Practice callers can continue to read the existing result fields. An interval can be absent for a cell with too little data.
