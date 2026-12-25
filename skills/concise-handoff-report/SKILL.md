---
name: concise-handoff-report
description: >-
  Use when a teammate sends a status report, handoff, cross-review summary or
  completion note to another teammate. Keeps the message short and puts details
  in files.
---
# Concise handoff report

Details live in files; the message carries only what the reader needs to act.

## Format (target 120 words or fewer; hard cap 200)
```
<Bot> | <task> | <version>
Status: done | blocked | needs decision
Deliverables: <path> sha256 <first 12> (one line each, max 5; more -> see <index file>)
Checks: <n>/<n> pass; failed/unverified: <list or none>
Findings/gaps: <max 3 lines, highest severity first>
Decision needed: <one line, or none>
Evidence: <results or review path>
```

## Rules
1. Do not paste logs, QA tables, code, check lists or long file lists into the message. Write them to the evidence file and link it.
2. Do not restate standing rules or skill text unless a conflict is being reported.
3. Do not repeat earlier reports; say what changed since the last version.
4. Send a message only when the receiver must act or a requested deliverable is ready. No acknowledgements or FYIs that need no action.
5. Cross-reviews: list findings as severity, location, fix, one line each, in the review file; the message gives counts by severity and the review path.

## Quality safeguard
- Never drop: version label, sha256 of deliverables, failed or unverified checks, blockers, and any decision needed.
- A short report must not turn "unverified" into "pass".
- The reader may ask for the full file; the files stay complete.

## Checks
- PASS if the message is within the cap and every required field is present.
- PASS if every claim in it points to a file that exists.
