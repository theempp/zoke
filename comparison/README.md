# Zoke offline comparison

## Windows PC

Use Windows 11 with the [Windows Sandbox CLI](https://learn.microsoft.com/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-cli) enabled, Python 3, Node 24, npm and system Chrome under Program Files. Run from the AYZO2 root. Package installation is a separate online step on the PC. The test launcher never downloads packages.

```powershell
python -I -B comparison/offline-windows.py --probe
npm ci --ignore-scripts --no-audit --no-fund
npm --prefix comparison ci --ignore-scripts --no-audit --no-fund --engine-strict
python -I -B comparison/offline-windows.py
```

Stop if the probe fails. Keep the SDK and its lock in the PC comparison directory. The root app uses its original locked Playwright dependency. Do not run the test programs directly on the host for an offline run.

The launcher stages code, dependencies and executables in a temporary archive. It starts a disposable guest with networking and clipboard redirection disabled. The archive is mapped read-only. Only the newly created, ignored `private/comparison/win-*/` evidence folder is mapped for writing. The guest invokes Node with a limited environment and tracing disabled. Parent and child must have only loopback interfaces, exchange data on loopback and receive ENETUNREACH for reserved IPv4 and IPv6 addresses. The Node guard runs before the baseline and repeats the child probe before each adapter loads. A timeout or a different socket error fails the probe.

The full run executes the four baseline programs from the root test script, policy tests and both comparison orders. Read `run.log`, the four replay JSON files and `scorecard.md` together. Each engine's second browser pass replaces its first set of screenshots in that run folder. An incomplete run is never a pass. The launcher stops only the sandbox it created. If interrupted, use `wsb list` and match the printed guest ID before stopping an orphan. Preserve previous evidence folders.

## macOS and original scope

Run `npm run compare` from AYZO2 on macOS with Node 26, Playwright and local Chrome. The comparison runs under `sandbox-exec` and never installs dependencies. Exit 0 means the two runs agree, 1 indicates a test failure and 2 indicates a missing SDK. Run the ordinary v0.4 regression tests with `comparison/offline.sh npm test`.

**Original Mac decision** — Keep the existing JavaScript workflow. The Mac review could not verify the SDK adapter. The root app has no SDK dependency. Keep installation on the PC only.

## Reproduce the checks

- The server receives the comparison option only from a test fixture. The default workspace started by `npm start` retains its original grant behavior. Each fixture uses a temporary SQLite directory, four fictional accounts and a loopback port. The fixture deletes the temporary store when it closes.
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
