# Zoki backend checkpoint · 22 December 2026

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
