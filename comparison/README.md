# Zoke offline comparison

**Keep JavaScript pending review.** The SDK is isolated under `comparison/` on the Windows PC. The root application has no SDK dependency. Use the [Windows guest procedure](Windows.md) for the paired run.

## Windows findings · 22 December 2026

The test guest ran Windows 11 build 26100.10253 with Node 26.15.1, npm 11.21.3, Playwright 1.66.1 and Chrome 159.0.8154.113. Networking was disabled when each replay guest started. Loopback worked in parent and child processes. Both received `ENETUNREACH` for external IPv4 and IPv6 probes.

| Check | Result |
|---|---|
| Workspace | Started on loopback with fictional logins. Checked setup, Projects, Team access and Inbox, signed out and stopped the server. |
| Baseline | Four regression programs and 11 unit tests passed. JavaScript passed 24/24 across two orders. The absent SDK produced 24 blocked entries and exit 2. |
| Paired run | 48/48 passed, zero blocked, exit 0. Each engine matched the baseline across 387 events per run, including permissions, state fingerprints and recovery. |
| Browser | Both engines passed at 1440 × 930 and 390 × 930 with 12 account switches per replay and zero unexpected Node TCP or page requests. |
| Case J | North Mill won at $425 for 50 shirts including $25 shipping. After the leader and recipient changed, the old approval failed. Two simultaneous attempts to use the new approval returned 200 and 409. One dry-run contact receipt survived restart and retry. |

The decision screenshots matched byte for byte at both widths. The file-access screenshots differed only on a blurred background button below the dialog. The suite compares behavior and layout checks. Screenshot hashes were checked separately.

**Case D diagnosis.** Revoking access before the specialist read caused the SDK to wrap Zoke’s `Denied` in `ToolCallError`. The server returned 500 instead of 409. The adapter now rethrows only the underlying Zoke exception from that wrapper. A separate offline check preserved genuine 403 and 409 denials and left a lookalike error wrapped.

**Maintenance.** The JavaScript adapter has 13 nonblank, non-comment lines versus 76 for the SDK. The separate lockfile adds 27 installed packages, including Agents SDK 0.25.0 and its peer Zod 4.6.7. Both paths rely on Zoke for checkpoints, permission checks and retry protection. The scripted SDK showed no recovery advantage here. Test native SDK pause and resume separately before considering a switch.

## Reproduce the checks

On macOS use `npm run compare` for the JavaScript baseline under `sandbox-exec` with Node 26, Playwright and local Chrome. Run the ordinary v0.4 regression tests with `comparison/offline.sh npm test`. Keep SDK installation on the Windows PC. The launcher exits 0 for matching runs, 1 for failure and 2 for an incomplete comparison.

- The server receives the comparison option only from a test fixture. The default server supports a separate [supplier workflow with task, project and remembered grants](../docs/Zoki-PC-handoff.md#javascript-supplier-task-on-the-default-server). The default server requires [explicit consent](../docs/Zoki-PC-handoff.md#optional-remembered-supplier-access) for cross-project reuse. Its regression tests run separately from the adapter replay. Each fixture uses a temporary SQLite directory, four fictional accounts and a loopback port. The fixture deletes the temporary store when it closes.
- The test runner starts JavaScript then SDK, followed by SDK then JavaScript in new processes. It compares state fingerprints and event sequences after each pass. The fixture freezes business time, request IDs, replies and file data. Sessions and passwords stay random and out of reports. A blocked SDK entry never counts as a pass.
- The assigned researcher reads one fictional supplier sheet. Shipping starts unknown. The revised sheet adds $25 shipping and North Mill totals $425 for 50 shirts. A separate public quote and private budget test what teammates can infer. Only two approved messages can enter the group from this worker. This limited vocabulary cannot establish that arbitrary model replies are private.
- The adapters delegate research and stop at the missing shipping value. Zoke stores a short checkpoint and rebuilds the worker scope after SQLite reopen. A fresh run resumes from the revised sheet. No hidden agent history or provider credentials are needed. Zoke owns handoff, owner decisions and retries in both paths. This compares tool delegation under Zoke’s pause policy, without testing native SDK session persistence.
- An owner may choose task, project or remembered access. Revocation in this single-file fixture removes the specialist’s access across both projects. The server checks the live session and workspace revision before a read, before group publication and at commit. Case D holds an in-flight request at each side of the read to exercise revocation.
- For a stale revision, locate the 409 event in case K and compare submitted with stored version. Case J discards both returned states, reads the committed state and retries after restart. One receipt must remain. To diagnose a divergent run, compare the first differing event and the preceding state fingerprint before inspecting the adapter.

## Evidence and limits

The local scorecard and JSON reports are in `private/comparison/`. That ignored folder also contains the access and edited-recipient captures for both viewport widths. Keep these files out of builds and Git. Compare only adapter files when counting workflow code. Record new dependencies and diagnosis steps separately. Require every case to pass before weighing any maintenance advantage.

The macOS sandbox denies outbound non-loopback connections to the runner and its children. The guard checks denial against a reserved test address before loading an adapter. During the replay it counts unexpected Node TCP attempts and Playwright page requests. It does not count all internal Chrome background activity at the OS level. No OAuth, real Drive, live model, spending, publishing or email delivery is exercised.

## Build notes

Based on AYZO2 v0.4 at `dc21758`. The comparison reuses the owner commands and approval rules in policy.cjs. No old profile grant is converted into a remembered grant. The file picker, research controls and recipient edit are rehearsal controls. The shared dialog keyboard handler now cycles focus inside an open dialog.

Checked against [Zoke design library](../references/README.md) entries **Visual system**, **Projects and chat** and **Home**. The file and decision dialogs keep the white surface, dark labels and single blue action at 390 × 930 and 1440 × 930. The group keeps the roster and message thread. Home shows the latest research result per project. The existing v0.4 supplier card remains separate from the simulated Drive task.
