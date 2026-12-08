**Claude → Jerome**

**Status:** Ready for review
**What:** one sentence on what this PR does, and the issue it closes (`Closes #N`).
**Next:** who does what next (only Jerome or Mihika merge).

Stacked? Use `gh stack` (see AGENTS.md); GitHub shows the order, so no `[1/3]` in the title.

<details><summary>Details</summary>

## Why
The reason, with a link to the spec or decision record.

## How to check
- Commands to run or steps to click through.
- Screenshots at 1280x720 for any UI change.

`npm run check` output:

```
paste here
```

## Notes
Anything surprising, risky or left for later. Delete if empty.

## Checklist ([spec](../blob/main/docs/v2-spec.md#pr-checklist-the-reviewer-uses-this))
- [ ] Solves exactly one issue and links it
- [ ] Tests added or updated, and `npm run check` output pasted
- [ ] No raw percentage sliders. Every new term is in the glossary and used consistently
- [ ] Lessons, help text, `DecisionFlow` and replay reasons still match what the bot does
- [ ] No single-letter names, no comment that apologizes for code, files stay short
- [ ] Engine changes are deterministic, and the cross-check still passes
- [ ] Decision record added for any design choice

</details>
