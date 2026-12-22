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

The [supplier API regression](../tests/supplier.cjs) runs against the normal SQLite server with no comparison adapter. The Windows launcher includes it alongside the five other regression programs. Use the [disconnected guest procedure](../comparison/Windows.md). The browser has no new controls.

1. Enable quote access for researcher 1. Submit `grant` for Kite (group 0) or an owner-created project containing researcher 1 with `duration: "task"` or `duration: "project"` and `file: "<workspace-id>/suppliers"`. Each command uses the current workspace version. An existing pending or approved request blocks the grant.
2. Submit `research`. Missing shipping pauses the task. The checkpoint stays in SQLite. After reopening, submit the existing `quote` command with the current revision, price 25 and a null note for the first price. Repeat `research` to read `groups[group].supplierTask.result`. Totals use integer cents.
3. Choose a coordinator and submit `rehearse` to draft one contact. Changing leaders preserves pending decisions and clears delegation. For North Mill, `editRecipient` takes the current request ID and `orders@northmill.example`. It archives the old request and issues a new pending ID. Use the existing decision and dry-run commands. A receipt records local use only.
4. A later quote revision requires fresh research across active projects because the fictional sheet is shared within the workspace. Each project has its own task, messages, checkpoints and decisions.
5. Send `finish` or `cancel` to close a task. Reads stop immediately. A project grant survives closure and restart. Send `nextTask` with just the same group number to start fresh. The server rechecks the researcher, membership, file and profile. Previous requests move to history. The new task inherits no approvals, delegation, assignments or checkpoint.
6. Send `withdraw` for the project even between tasks to remove its grant. A new task-only grant also replaces an existing project grant. Turning off the researcher's profile source clears all their supplier grants, including idle ones. Re-enabling it restores none.

The original sample uses profile-only quote access in Kite until the workspace starts its first scoped supplier task or the owner opts into remembered supplier access. After that, reads require an active task in the selected project. Existing tasks without a duration retain one-task access. Use the stable project ID when retaining a reference across workspace versions.

### Optional remembered supplier access

Remembered access starts off. Only the signed-in owner can opt in. Enabling quote access on a profile or changing conversation memory never grants cross-project access. The [remembered access tests](../tests/remembered.cjs) exercise these commands through the default server.

| Owner command | Effect |
| --- | --- |
| `rememberSupplierAccess` with `actor: 1`, `file: "<workspace-id>/suppliers"` and `consent: true` | Save permission for this researcher and this fictional file across existing and future projects in the workspace. The server returns the ID in `state.rememberedSupplier.id`. Consent alone starts no task. |
| `nextTask` with `group` | Prefer an independent project grant. Otherwise use current consent for eligible projects where researcher 1 is a member. Each task stays bound to the grant it started with. |
| `withdraw` with `group` | Stop this project's work and exclude it from the current consent, including between tasks. Choosing a task-only grant also excludes the project from automatic reuse. Other projects keep their permissions. |
| `revokeRememberedAccess` with the current consent `id` | Stop every task using that consent, clear its checkpoint and result, and invalidate pending and approved requests. Keep receipts, independent task and project grants, and conversation memory intact. |

Explicitly consenting again creates a new ID and a new set of eligible projects. Prior exclusions apply only to the consent they were made under. Old tasks and decisions stay closed. Each new read and dry run checks the active task, project membership, file and profile again. Contact still requires its own exact, single-use approval.

### Stable agent and project IDs

The default server assigns UUIDs to agents and groups, including projects. The built-in Chief, researcher and Kite project keep their roles by ID. Renaming a person or creating another project with the same title cannot transfer authority. Reset creates new identities and invalidates old references.

| API operation | Identity fields |
| --- | --- |
| Read state | Use `state.agentIds[i]` for the agent shown at position `i` and `state.groups[i].id` for a group or project. Team access also returns `agentId`. |
| Send commands | Pass the UUID in `agent`, `actor`, `lead`, each member of `ids`, or `group` as applicable. New agents still use the next numeric position on creation. The server assigns their IDs. |
| Read access or send a message | Use `?group=<project-uuid>` or a room key formed by prefixing the UUID with `a` for an agent or `g` for a group. |

Existing clients can still use numeric positions with the current workspace version. The API keeps returning numeric membership and assignment fields for compatibility. Resolve them against the same response. All persisted relationships, including message rooms, grant exclusions and receipt actors, use stable IDs. New requests record the leader ID alongside the display name. Earlier requests keep the original name because it may be ambiguous.

On first normal startup, the [SQLite migration](../identities.cjs) upgrades schema 1 to 2 in a single transaction and increments every existing workspace version. Refresh stale clients before submitting another command. Use the upgraded server with that store. The deterministic comparison adapter uses its own disposable schema. The [identity regression](../tests/identities.cjs) checks migration, rollback, duplicate names, reordered records, stale and foreign IDs, ownership of receipts and retries on the default server in the offline guest.

### Per-draft revisions

Each proposal has a stable `draftId` and its own `revision`, starting at 1. The current request `id` identifies one decision. A client must still send the current workspace `version` with every command. The shared sheet uses a separate `state.revision`.

To change a proposal, send `editProposal` with the group ID, current request ID, expected proposal revision and complete replacement payload. For example, the following command changes the sample amount in cents.

```js
const payment = group.requests.find(r => r.payload.kind === "payment");
const command = {
  type: "editProposal",
  group: group.id,
  id: payment.id,
  revision: payment.revision,
  payload: { ...payment.payload, amountCents: 2500 },
};
```

- A coordinator must be in place. Only a pending or unexpired approved proposal can change. The server validates the action type and exact fields. Supplier tasks still require live access, the reviewed total and a permitted recipient. The existing `editRecipient` command uses the same revision logic.
- An edit archives the previous version, increments that draft's revision and issues a new pending request. Even reverting to the original payload requires a fresh decision. Expiry renewal keeps the draft revision and replaces the decision ID. A decision grants one exact dry run.
- The sample payment and supplier contact depend on the shared sheet. A quote change marks their open requests stale. The launch post is independent. Refreshing decisions replaces only stale entries and retains all other approvals, expiries, denials and receipts. Supplier comparisons must be rerun before refreshing contact requests.
- The server reads earlier requests as revision 1 of individual drafts. It keeps their IDs, decisions and original expiry times. A mismatched legacy quote revision stays blocked. These fields persist on the next successful write.

The [draft regression](../tests/drafts.cjs) runs as part of the offline supplier suite. It covers same-group and cross-project isolation, duplicate edits, reverts, dependency refresh, earlier records and restart retries. This is a backend API change. The existing browser requires no changes.
