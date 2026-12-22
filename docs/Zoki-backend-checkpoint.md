# Zoki backend checkpoint · 22 December 2026
## PC Stage A review · 22 December 2026

Backend only from 74bba5a, Project Control 5deb87f. Supersedes the confirmation instructions below. Prior safety interruption reported by handoff. Resumed scoped offline work only. Mac, interface, integration, SDK, deployment and publishing remain paused.

**Contract.** reviewLeadership returns version, from and to (stable ID and display name, null for collaborative) and an opaque confirmation. Show both identities. Send coordinate with the same group, mode, lead, version and confirmation. Cancel via cancelLeadership with confirmation at that version. One current review per session, in memory only. Replacement, cancellation, workspace changes, restart or eviction invalidate the choice. Preview and cancel write no workspace data. Chat messages never transfer leadership. The server cannot prove a person saw the names.

**Authority limit.** The workspace owner's draft approval survives leadership and SQLite reopen until a relevant quote change. It confers no execution rights. Every executable approval depends on leadership or delegation. Neither survives a change of leader. No independent same-team execution grant exists to validate against person, scope, revision, expiry and dependencies. Research access cannot substitute. Pending proposals survive. Inherited approval requires an explicit authorized actorId. Inbox and Board must use the same request ID and decide command. Duplicate approvals raced to 200/409. A conflicting decline was denied before and after restart, as was repeat approval after restart. These are API checks only.

**Evidence.** Private baseline-stageA-red recorded 200 instead of 403 for direct transfer. Windows Sandbox, disposable fixtures, networking disabled, Node 26.15.1. Parent and child loopback passed, external IPv4 and IPv6 unreachable. Guards reported zero unexpected Node attempts. baseline-stageA-1 and baseline-stageA-2 passed identities and supplier. Final fixed-grant North Mill run (50 shirts, $425 including $25 shipping) took 275 ms, 10 committed workspace updates by version delta excluding sessions and setup. Chat, cancellation, superseded choice, wrong target and old queued action checked. Mira approved afresh. Competing simulated dispatch and verification each produced 200/409. Unknown outcome stayed in Verify across transfer and restart without resend. Trusted fixture confirmation produced one Mira receipt across reopen. No live delivery or production data tested.

**Suite remains red.** npm test passed isolation and permissions for four owners on both runs, then Chrome smoke timed out on Save team (tests/smoke.cjs line 102). The existing client sends coordinate without confirmation and cannot complete that flow. Separate tests/switch.cjs passed all 12 switches in baseline-stageA-2. Named confirmation, inherited actor selection and shared Inbox/Board UI remain unverified. Review this contract before Stage B.

## Paused after integration review · 22 December 2026

Enzo paused this checkout while the other chat finishes. No merge or push. Project Control at `a383371` also pauses all Mac work, including branch reconciliation. Preserve Mac drafts in place.

- Tested a disposable offline snapshot of PC `078790f` and published Mac `0dfde9e`. No text conflicts between those tips. Preserve both sets of server.cjs changes. Identity, supplier, npm test and Home passed at their tested scope, including four Home widths and 12 account switches. Recovery produced one Mira receipt in 233 ms with 10 workspace updates.
- **Blocker reproduced at 1440 px.** In the smoke flow, transfer Kite production from Otis to Mira. Approve the pending supplier contact instead of declining it. The client omits actorId and receives 403 with a reload prompt. Keep the actor check. Named confirmation and shared Inbox/Board decisions remain unverified. Private evidence stays in baseline-review and baseline-inherited under private/results.
- Against main `f5bf7e6`, both branches conflicted in AGENTS.md. Mac also conflicted in docs/Zoke-regroup.md and references/README.md. Mac-only `04ef2f3` was unavailable here. Recheck current tips and the other chat's outcome before resuming.

When Enzo returns, rerun the inherited approval case against the latest work before assigning any repair.

## PC · M01 leadership safety · 22 December 2026

Local review on `codex/zoki-backend` from `536a948` (code `e623fd0`). Project Control checked through `86b8c3a`. Earlier checkpoints below are historical.

**Reproduction.** With supplier access fixed, the old server accepted Chief’s queued North Mill contact as Mira when retried against the latest version. The new [identity test](../tests/identities.cjs) now expects 409 with the old workspace version and 403 with the current version. The fixture covers 50 shirts for $425 including $25 shipping.

**Option A.** A chat message leaves leadership alone. Send `reviewLeadership` with the same group, mode and lead as `coordinate` to read both IDs, names and the workspace version. Discard to cancel. Confirm with `coordinate` at that version. Chief stays on the team. Assignment, task, pending decisions, history and grants survive. Delegation clears. Outstanding approvals become stale, including older approvals with no bound actor. Request a fresh decision with `rehearse`. Approval defaults to the current proposal leader. For a delegate or a pending proposal inherited from another leader, supply the exact current `actorId` on `decide`. Only the approved actor can use it.

**Evidence.** Windows Sandbox with networking disabled, Node 26.15.1. Parent and child loopback passed, external IPv4 and IPv6 returned ENETUNREACH, guard recorded zero unexpected Node attempts. Offline baseline passed before edits. Final passes included `node tests/identities.cjs`, `node tests/supplier.cjs` and `npm test` in the guarded guest. Local logs are under `private/results/` in baseline-start, baseline-red2 and baseline-check.

- Isolation and permissions passed for four owners, Chrome smoke passed at 1440 and 390 px, and all 12 browser switches passed.
- Fixed-grant sequence took 305 ms including two SQLite reopens. Ten committed workspace updates measured by the version delta, excluding login/session writes and fixture preparation. Preview and cancellation left the version unchanged.
- Competing simulated dispatches and competing verifications each returned 200/409. The persisted attempt stayed in Verify after a second leadership change and restart. Unknown or client-asserted success could not resend or create a receipt. Trusted fixture confirmation yielded exactly one dry-run receipt attributed to Mira across another restart. The supplier suite also raced ordinary dry runs.
- Only the test fixture enables uncertain dispatch via an injected set of confirmed attempt IDs. Verification is explicit. No external delivery, spending, live provider recovery, SDK replay or production store test. Existing UI does not call the new preview or supply inherited actor IDs. Inbox and Board should use one request ID. Their combined flow and named confirmation UI remain unverified.

**Regroup.** PC should review actor selection and the confirmation contract before integration. Mac should review Glass Home on desktop and mobile at `0dfde9e` per docs/home-study.md. Keep the `69f7450` sample thumbnail and asset list separate from backend command edits in server.cjs. Hold Home integration, event feed, SDK, comparison, live services and deployment. Project Control should compare both tips again before combining work.

## Historical backend checkpoint

The JavaScript backend on `codex/zoki-backend` is ready for review. The last implementation commit is `5e5544a`. The branch starts from the Windows comparison at `f682e2e`. The Home and avatar work is separate. This checkpoint includes no UI changes, deployment or SDK migration.

## Saved work

| Commit | What changed |
| --- | --- |
| `fca7296` | Supplier research pauses for shipping and resumes from a server checkpoint. A contact requires one exact owner approval. |
| `15ec910` | Project grants carry across tasks. Pending decisions, assignments and checkpoints stay with their original task. |
| `2745b0d` | Remembered supplier access requires explicit consent. Revoking it preserves independent grants and conversation memory. |
| `60e1f7e` | Stable agent and project IDs survive renames and reordered records. The SQLite upgrade rolls back on invalid references. |
| `5e5544a` | Each proposal has its own revision. Editing it requires a fresh decision. Quote changes invalidate dependent requests while the independent launch post retains its approval. |

See the [PC handoff](Zoki-PC-handoff.md) for commands, scope and migration details. The default server upgrades existing schema 1 stores to schema 2 on startup. Only disposable stores were tested. Back up an existing store before upgrading.

## Verification

All five implementation commits passed their offline checks. The archived JavaScript files changed since the comparison baseline were checked against each commit. The final run used Node 26.15.1 in a networking-disabled Windows Sandbox. Parent and child loopback succeeded, external IPv4 and IPv6 returned ENETUNREACH, and the guard passed before replay.

- Six regression programs and 11 unit tests passed. Checks included four fictional owners, 12 browser account switches, both screen widths, identity migration, consent withdrawal, stale edits and exact approval reuse.
- The paired comparison passed 48 of 48 cases. The separate scripted pause and resume checks passed 28 of 28. Both replay orders agreed. The SDK comparison used a fake model and SDK 0.25.0 under comparison only.
- North Mill totaled $425 for 50 shirts with $25 shipping. Concurrent attempts returned 200 and 409. Exactly one dry-run contact receipt remained after restart and retry.

The [Windows instructions](../comparison/Windows.md) cover the standard suite. The separate pause and resume harness, raw evidence and screenshots stay local. No live model, tracing, spending or external dispatch was used.

## Resume here

The next proposed milestone is a verified event feed for completed work, blockers and decisions. It has not been implemented. Start with the [policy](../policy.cjs), [SQLite server](../server.cjs) and [draft tests](../tests/drafts.cjs).
