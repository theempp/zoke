---
name: regroup
description: Use when Enzo asks to catch up, regroup, debrief, sync PC and Mac, checkpoint work, identify open decisions or reconcile Zoke versions.
---

# regroup

## When to use
Catch me up, regroup, debrief, checkpoint, reconcile branches or an explicit Grill Me request. Not for critique, implementation or public research.

## Inputs and access
Git remote access, `origin/main:docs/Zoke-regroup.md`, local `main`, and the owner's latest handoff. Codex chat history only when running in Codex.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/regroup/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Every claim names its branch or commit and the device it was checked on. PC evidence never stands in for Mac.

## Output
Current goal, verified work, blockers, unknowns and one safe action. For each open decision: choice, recommendation, tradeoff and what it unlocks.

## Approval boundaries
Catch-up is read-only. Only main updates Project Control. Pushing needs Enzo. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
If fetch fails, label the last known checkpoint with its date and avoid overlapping edits. If there is no local baseline, say so.

## Reruns
Rerun `node tools/handoff.cjs delta` and report only what changed. Update today's entry for the same work instead of adding a second one.
