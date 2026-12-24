---
name: zoke-interactive-preview
description: Use for private playable Zoke HTML prototypes, gallery variants, simulated flows and the Create Agent picker.
---

# zoke-interactive-preview

## When to use
A clickable prototype or simulated flow. Not for changes to the real app.

## Inputs and access
zoke-design-system, plus `private/create3` when present. Private files do not travel through Git.

## Sequence
1. Run the entry checks in `AGENTS.md` if this chat has not.
2. Read [the canonical instructions](../../../.agents/skills/zoke-interactive-preview/SKILL.md) in full and follow them.
3. Carry the outcome through, then apply the checks below.

## Validation
Exercise keyboard, focus return, reset and reduced motion at 320, 390, 900 and 1440 px. No network requests.

## Output
A local playable link, the actions tested and the simulation limits.

## Approval boundaries
Fictional data, in memory only. Leave app files untouched. Sharing a link outside this PC needs Enzo. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
If the private study is absent, build from approved sources and label the missing inputs. Compare an older study with the latest recorded decisions before reusing it.

## Reruns
Write to a new versioned sibling folder. Never overwrite an earlier study.
