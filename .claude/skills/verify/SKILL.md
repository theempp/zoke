---
name: verify
description: Use before reporting any AYZO2 change as done, and when asked to verify, test or prove current work.
---

# verify

## When to use
After every change to code, tools, tests, skills, rules or docs, and on request.

## Inputs and access
Node 24 or later, Chrome, and `npm ci --ignore-scripts` run both in the root and in `docs/refined-home`. No network, accounts or keys.

## Sequence
1. Run `npm run verify`. All checks run in parallel, normally within a minute.
2. If a check fails, read its output and `.claude/state/verify/<name>.log`. Fix the cause, never the check, and rerun the single command it prints.
3. Repeat step 1 until everything passes. After three different failed fixes, stop and report the evidence.
4. Every run tests 04 Refined and captures it before and after, from temporary builds. `docs/refined-home/index.html` is not rebuilt. Open both images for each CHANGED screen and confirm that only the intended parts differ. For committed changes run `npm run verify -- --visual <base-ref>`.
5. For UI, also check keyboard order, focus and any screen the captures miss (they cover the opening state of Home, Projects, Reviews, Team, Schedule and Settings).

## Validation
The last line reads N/N passed and the exit code is 0. Only then does the Stop hook accept the work.

## Output
The pass count, each failure fixed along the way, the screens compared, and anything blocked with its reason.

## Approval boundaries
Runs only against temporary stores and fictional accounts. It never pushes, deploys or contacts a provider. Otherwise follow `.claude/rules/autonomy.md` without pausing.

## Missing or stale data
BLOCKED means a tool is missing. Install nothing globally. Report it as blocked, not passed. A result from before the latest edit is stale, so rerun.

## Reruns
Safe to repeat. Each run replaces the earlier logs and screenshots.
