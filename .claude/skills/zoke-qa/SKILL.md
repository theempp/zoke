---
name: zoke-qa
description: Use to reproduce Zoke bugs and independently check UI, accessibility, keyboard use, permissions and regressions.
---

# zoke-qa

## When to use
Verify behavior, review a change or audit accessibility. Repairs go to the owner.

## Inputs and access
Exact revision, expected behavior, fixture accounts, Node, Playwright and Chrome.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/zoke-qa/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Rerun each finding on the same input. Drop anything that does not reproduce.

## Output
Pass, fail or blocked for each check, with command, expected, actual, impact and private evidence.

## Approval boundaries
Report only. Permission to test never grants permission to patch. No live actions. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
A missing tool or device is blocked, not passed. Old results are historical, not current. Take unstated expected behavior from tests, docs and recorded decisions. If they disagree, report the conflict instead of a defect.

## Reruns
Use a fresh fixture each run. Merge duplicates of the same defect.
