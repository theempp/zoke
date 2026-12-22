# Zoke Project Control

## Current checkpoint · 22 December 2026 · M01 leadership safety

Goal: changing leaders cannot silently authorize an old command or duplicate a supplier contact. This is a shared checkpoint, not a live monitor. Earlier notes below are historical.

| Owner | Last verified | Next action |
| --- | --- | --- |
| PC backend | Stage A resumed from local 74bba5a on codex/zoki-backend, remote 536a948. The prior review reproduced a rejected inherited approval because the client omitted the actor. | Finish backend checks below and report evidence. Preserve identity checks. Hold client repair, named confirmation UI and Inbox/Board UI for Stage B review. |
| Mac Home | Desktop and mobile sample review completed. Both Mac chats confirmed the hold and preserved drafts. Local 04ef2f3 (planning worker) and remote 0dfde9e (startup guidance) diverge, with no Home changes. | Keep building paused. Reconcile both commits before new Mac work. Proposed wording for review only: “Draft approved · No order placed”. |
| Project Control | main · this record | Reconcile checkpoints and flag conflicts. Keep live integration, event feed, deployment and SDK changes on hold. |

**Hold** · Mac review is complete. Enzo paused all Mac work, including Expanded Home Posts and branch reconciliation. Preserve drafts in place.

### Final M01 verification · PC only

Enzo approved preserving independently authorized approvals across leadership changes when the person, permissions, content and relevant circumstances remain unchanged. Leadership or delegation that has ended cannot authorize a queued action. Require fresh approval when authority or scope changes or cannot be established. Never transfer an approval to a different person.

PC owns the final offline pass from 74bba5a (implementation 078790f). Test both preserved and invalidated approvals, confirmation safeguards and a single shared Inbox/Board decision. Recheck Option A below. Report any limits of the current permission model and separate server evidence from untested UI behavior. Integration remains on hold.

**Overlap** · Mac 69f7450 already touches server.cjs for the sample thumbnail and asset list. Preserve these changes separately for integration review. No further Mac server edits during M01. Never replace the backend with the Home branch. The older open leadership question is settled.

### Approved by Enzo · Option A

Passing a conversation leaves authority unchanged. Name both people on confirmation. Cancel changes nothing. Confirm transfers leadership and clears prior delegation. Chief stays a specialist with existing permissions. Preserve tasks, history and pending decisions. Review grants no access. Inbox and Board share one decision.

Stop undispatched work relying on former leadership. Verify already dispatched attempts, including after restart. If the outcome is unknown, mark it for verification and never automatically resend. Require fresh exact approval when the actor changes.

**Exit check** · Use the 50-shirt North Mill fixture ($425 including $25 shipping). With grants fixed, prove handoff, cancel, confirm, stale queued command rejection, fresh approval for Mira, restart recovery and one dry-run receipt across competing retries. Simulate uncertain dispatch offline. Record results, elapsed time and database writes. Separate tested backend behavior from UI or live delivery claims.

### Keeping both devices current

1. Fetch origin and read this record from origin/main. Check branch, local edits and published changes before assigning work. On a clean, behind-only assigned checkout, sync with a fast-forward when requested. If diverged, preserve edits and report drift.
2. At start, blocker, decision change or finish, give a short update with device, branch and commit, result, evidence, overlap and next action. Keep a dated handoff with the work on its branch when publishing. Project Control alone updates this top section on main after checking both tips. Label local-only progress explicitly.
3. Regroup on a conflict, changed dependency or M01 exit. Read both branch handoffs and compare changes even if this table is older. End handoffs with PC action, Mac action, holds and the next check. Keep private links and conversation identifiers out of Git.

## Meeting history

## 22 December 2026 · PC and Mac regroup

Use main for coordination. Fetch origin and read this record from any checkout with `git show origin/main:docs/Zoke-regroup.md`. Run `$regroup` in the meeting chat. This record supersedes the open leadership question and dirty checkout note in the Home study at 363a140. It covers four recent project chats on two hosts plus Git checkpoints. It does not establish the state of every remote working directory.

### Shared decisions

Glass is approved. Home comes first, one screen at a time on desktop and mobile. Prioritize backend correctness and efficiency before expanding the UI. Keep the existing JavaScript implementation. The SDK stays isolated in the PC comparison. A conversation handoff leaves authority unchanged. Appointing a leader requires confirmation naming both people. Preserve the former leader as a specialist within existing permissions and keep tasks, history and pending decisions.

| Work | Evidence | Status |
| --- | --- | --- |
| Backend | codex/zoki-backend at e623fd0, docs/Zoki-backend-checkpoint.md | Review base. Stable IDs, scoped permissions, recovery and stale approval checks. Prior offline report records 48/48 parity and 28/28 pause/resume checks. No rerun this meeting. |
| Home and controls | codex/zoke-home-study at 363a140, docs/Zoke-controls-PC-handoff.md | Design handoff. The PC sample Home opened from the older main app at c00e511. It does not demonstrate the backend branch or finished Glass UI. |
| Team through Handoff | codex/pc-screens-1-5-checkpoint at 2631f95, docs/Zoke-PC-screens-1-5.md | Leadership confirmation decided. Implementation still needs proof. |
| Windows comparison | codex/windows-comparison at b93f392 | Separate benchmark checkout updated. Backend includes later changes to replay and workflow. Do not replace them with older copies. |
| PC planning bridge | main at 3e17fa5 | Source checkpoint with neutral titles. 18/18 offline tests rerun. One local process observed. Earlier activation and synthetic worker succeeded. Live cross-bot delivery unverified here. |
| Earlier PC work | codex/pc-offline-checkpoint at afe19d4 | Historical comparison edits and admin-only bridge prototype preserved separately. Its 28 offline tests passed before archival. Do not deploy over the active no-admin installation. |

### Proposed next milestone

One PC backend chat owns policy.cjs, server.cjs, persistence and regression tests from e623fd0 in a dedicated worktree. Keep design and comparison chats read-only on those files. Before starting, check the remote tip and current tests. Reconcile AGENTS.md and this record deliberately at integration. Do not merge full historical branches to recover individual notes.

Test one supplier task across a leadership change. Cancel must preserve authority. Confirm must reject queued commands from the former leader. Restart must preserve pending decisions, require fresh approval for a new actor and produce only one dry-run receipt on retry. Measure transaction count and elapsed time against the same fixture before optimizing. Defer the proposed event feed until this contract is verified. No new implementation started at this meeting.

## 22 December 2026 · Regroup follow-up

Reviewed four accessible PC and Mac project chats and fetched Git tips. The comparison checkout and screen worktree are clean. The PC listener process is present. End-to-end Telegram delivery remains unverified. The previous Mac audit and archived Windows prototype are historical evidence only.

Keep one PC backend writer on codex/zoki-backend at e623fd0. The recommendation is unchanged, with a narrower first test. In tests/identities.cjs, access is revoked before leadership changes. The test covers stale access, competing retries and restart, but cannot isolate the effect of a leadership change alone. Keep access constant and test cancel, confirm and queued actions. Require fresh approval for the new actor, retained history and a single receipt across restart. Then measure latency and database writes on that scenario, address demonstrated bottlenecks and expose verified events to Glass Home. No feature work or regression rerun this meeting.
