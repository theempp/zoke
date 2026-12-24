---
name: zoke-design-system
description: Use for Zoke visual decisions, screen critique, reference capture, Home layout, avatar identity, setup and chat consistency.
---

# zoke-design-system

## When to use
Critique a screen, choose a visual direction or capture a reference. Playable prototypes go to zoke-interactive-preview.

## Inputs and access
`references/README.md`, the relevant originals and the latest recorded decisions.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/zoke-design-system/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Each visual choice cites a reference entry or approved decision. Compare 390 and 1440 px renders.

## Output
Findings or a direction with its references, what is approved, what is only inspiration, and affected screens.

## Approval boundaries
Brand and Trace holds stay in force. App code belongs to Foundation. New reference originals are added, never overwritten. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
Record an unavailable reference as missing. If no reference covers the choice, use an approved pattern and label it provisional. If `references/` is empty or has no approved pattern, stop the visual work and ask Enzo.

## Reruns
Check the reference log for the same URL or file before adding an entry.
