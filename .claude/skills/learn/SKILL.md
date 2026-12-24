---
name: learn
description: Use after a repeated or costly agent mistake, a correction from Enzo, a guard misfire, or when asked for a postmortem.
---

# learn

## When to use
The same mistake happened twice, one mistake cost real rework, or Enzo corrected how work is done. Skip one-off typos.

## Inputs and access
The failing command or message, `.claude/state/guard.jsonl`, `.claude/rules/learnings.md` and git history.

## Sequence
1. State what happened, the cause and why existing checks missed it.
2. Pick the strongest fix that fits: hook in `.claude/hooks/guard.cjs`, then test in `tools/`, then skill, then a rule in prose.
3. Add a case to `tools/setup.test.cjs` when the fix is a hook.
4. Update `learnings.md` and remove lines that a check has made obsolete.
5. Work that outlasts this chat goes to its owner's handoff, and `docs/Zoke-regroup.md` on main for cross-chat state. When more than about five tasks are open across chats, propose one Linear project as the task board and keep only its link in the repo.

## Validation
The new check fails on the original mistake and passes on correct work. Then run `/verify`.

## Output
One line in `.claude/rules/learnings.md`: date, mistake, where the fix lives. Report the cause in one sentence.

## Approval boundaries
Tightening a check needs no approval. Loosening a stop boundary or lifting a hold needs Enzo. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
If the mistake cannot be reproduced, record nothing permanent and say what evidence is missing.

## Reruns
Search `learnings.md` first. Strengthen the existing fix instead of adding a second line.
