---
name: zoke-engineering
description: Use to build, diagnose, repair, refactor or optimize Zoke code, tools and tests.
---

# zoke-engineering

## When to use
Code changes and defects. Verification alone goes to zoke-qa.

## Inputs and access
Branch and owner from Project Control, `package.json` scripts, Node 24 or later and Chrome.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/zoke-engineering/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Show the failing case first, then run `/verify` until it passes. Cover one denied action and one recovery.

## Output
Cause, diff summary, commands with results, decisions taken and anything blocked.

## Approval boundaries
`server.cjs` and `policy.cjs` change only on codex/zoki-backend. Elsewhere deliver a failing case and proposed diff. Pushing or paid providers need Enzo. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
Recheck the owner's branch before relying on a handoff. Report a missing dependency as blocked.

## Reruns
Inspect the current diff before reapplying a fix. A retried action must leave one receipt.
