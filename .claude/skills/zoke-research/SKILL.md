---
name: zoke-research
description: Use when Zoke needs public research, recent trends, social evidence, relationship mapping or audience writing from sources.
---

# zoke-research

## When to use
Public facts, trends or audience copy. Internal status goes to regroup.

## Inputs and access
A public question. Web access or `public_trends.py`. Check that a provider key exists without printing it.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/zoke-research/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Open the primary source for each claim. Keep source, date and inference separate.

## Output
Answer first, then linked sources with dates, disagreements and gaps.

## Approval boundaries
Public topics only. Never send private Zoke material to a provider. Firecrawl within its configured plan is the default. Buying credits, upgrading a plan, any other paid provider and posting need Enzo. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
If a provider fails or returns nothing, say so. Never fill the gap with private notes. Date anything older than the question allows.

## Reruns
Reuse a same-day result and cite when it was fetched. Do not repeat paid calls.
