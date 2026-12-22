# Zoke meeting record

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
