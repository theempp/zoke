---
name: visual-brief
description: Use for comparisons, roadmaps, multi-part handoffs or any reply likely to exceed 150 words, and when asked to shorten or visualize an explanation.
---

# visual-brief

## When to use
Long answers for Enzo. Skip it for short answers or when Enzo asks for depth or another format.

## Inputs and access
The finished answer and its evidence. No extra access.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/visual-brief/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Every decision, blocker and failed check in the long version survives in the short one.

## Output
One compressed reply, sent once, ending with one concrete next action and its payoff.

## Approval boundaries
Formatting only. It never authorizes the work it describes. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
Write unknown for missing facts. Date any figure that may be old.

## Reruns
Revise the existing brief. Do not send both versions.
