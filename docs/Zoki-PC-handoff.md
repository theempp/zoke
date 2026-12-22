# Zoki implementation roadmap · PC handoff

**Continue AYZO2 (Zoke) on Enzo’s PC. Install the OpenAI Agents SDK on that PC only.** Keep the Mac and the root app free of the SDK. Keep the current JavaScript workflow until the comparison supports a change.

PC checkout → verify offline isolation → install pinned SDK under `comparison/` → replay both engines → decide

| Checkpoint | What to do |
|---|---|
| Transfer | Use the [Windows instructions](../comparison/Windows.md) for a separate checkout of `codex/windows-comparison`. Preserve existing work. |
| Environment | Identify the PC operating system, Node, Chrome and Playwright. Run `node comparison/windows.cjs` in a disconnected Windows guest after checking child-process blocking, loopback and the guard. |
| SDK | Restore the pinned SDK from the comparison lockfile only in the PC staging guest. Keep keys, tracing, real services, model spend and external actions off. |
| Evidence | Run the baseline tests and both replay orders. Compare events, permissions, recovery, receipts and browser results. A blocked SDK run is incomplete. The draft adapter uses a fake model and Zoke checkpoints. Native SDK pause/resume needs a separate test. |

## Earlier proposal, pending decisions

| Preserve | Explore after the comparison |
|---|---|
| Collaborative by default | Coordinate parallel work in code |
| User-selected leader or Chief | Delegate to specialists with agents as tools. A conversation handoff never elects a leader. |
| Exact, revocable, single-use decisions | Server-only checkpoints, per-draft revisions, revalidation on resume and duplicate protection |
| Private workspaces and project access | Stable IDs, scoped tools, separate memory consent and validated results |
| Milestone feed and Inbox | Verified progress events and evidence, with optional incremental TypeScript adoption |

**First scenario** — Compare 50 shirts → request missing shipping → add $25 → verify North Mill at $425 → change leader → preserve pending decisions → record one dry-run receipt. Keep live agents, pilots and external dispatch on hold.

See [the original decisions](AYZO2%20planning%20checkpoint.md) and [the three SDK references](../references/README.md#agents-sdk-research). Use [Visual Brief](../.agents/skills/visual-brief/SKILL.md) for progress and decisions.

## JavaScript supplier task on the default server

The [Kite API regression](../tests/supplier.cjs) runs against the normal SQLite server with no comparison adapter. The Windows launcher includes it alongside the four earlier regression programs. Use the [disconnected guest procedure](../comparison/Windows.md). The browser has no new controls.

1. Enable quote access for researcher 1. Submit `grant` for group 0 with `duration: "task"` and `file: "<workspace-id>/suppliers"`. Each command uses the current workspace version. An existing pending or approved request blocks the grant.
2. Submit `research`. Missing shipping pauses the task. The checkpoint stays in SQLite. After reopening, submit the existing `quote` command with the current revision, price 25 and a null note for the first price. Repeat `research` to read `groups[0].supplierTask.result`. Totals use integer cents.
3. Choose a coordinator and submit `rehearse` to draft one contact. Changing leaders preserves pending decisions and clears delegation. For North Mill, `editRecipient` takes the current request ID and `orders@northmill.example`. It archives the old request and issues a new pending ID. Use the existing decision and dry-run commands. A receipt records local use only.
4. A later quote revision requires fresh research. Withdrawal, cancellation, completion or disabling the researcher's source closes the grant. Re-enabling the profile alone cannot reopen it. A new grant starts another task.

This first scenario uses the existing fictional workspace quote revision and fixed team and researcher IDs. Project and remembered file grants remain comparison-only. The ordinary sample rehearsal remains available for groups that have never started a supplier task.
