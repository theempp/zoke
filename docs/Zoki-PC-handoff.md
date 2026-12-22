# Zoki implementation roadmap · PC handoff

**Continue AYZO2 (Zoke) on Enzo’s PC. Install the OpenAI Agents SDK on that PC only.** Keep the Mac and the root app free of the SDK. Keep the current JavaScript workflow until the comparison supports a change.

PC checkout → verify offline isolation → install pinned SDK under `comparison/` → replay both engines → decide

| Checkpoint | What to do |
|---|---|
| Transfer | For a fresh checkout, run `git clone AYZO2-PC.bundle AYZO2` beside the bundle. For an existing checkout, fetch its main branch from the bundle and reconcile local work without overwriting it. |
| Environment | Identify the PC operating system, Node, Chrome and Playwright. [Comparison instructions](../comparison/README.md) currently assume macOS. On Windows replace the sandbox launcher and verify equivalent outbound blocking for child processes, loopback access and the guard probe before replay. |
| SDK | Verify compatibility and pin the package in an isolated comparison manifest and lockfile on the PC. Keep keys, tracing, real services, model spend and external actions off. |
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
