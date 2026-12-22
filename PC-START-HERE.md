# Continue Zoki (AYZO2) on Enzo’s Windows 11 PC

The approved plan was completed on `codex/windows-comparison` in https://github.com/theempp/zoke.git. Preserve local work and use a separate worktree if needed. No bundle is required.

Read any applicable AGENTS.md, then docs/Zoki-PC-handoff.md, comparison/Windows.md, comparison/README.md and README.md. Use the Windows instructions for platform-specific steps. The Mac baseline passed all 12 JavaScript scenarios. See the [Windows results and recommendation](comparison/README.md) before repeating the checks below.

1. Inspect the PC, existing checkout and available virtualization. Install missing development prerequisites. Use a disposable Windows guest for testing. Keep the host connected.
2. Follow comparison/Windows.md to stage dependencies, disconnect the guest and verify isolation. Require local connections to work and external connections from child processes to be blocked. Stop replay if isolation is uncertain.
3. Launch the workspace with fictional accounts. Verify setup, Projects, Team access and Inbox. Run `node comparison/windows.cjs` for regression, permissions, browser and baseline replay tests. Save baseline results locally before restoring the staging snapshot.
4. On this PC only, pin a compatible OpenAI Agents SDK under comparison/ with its own manifest and lockfile. Leave root dependencies unchanged. Disconnect the guest again, repeat isolation checks and run all 12 scenarios in both engine orders.
5. Compare permissions, events, browser results, recovery and receipts. Verify the 50-shirt scenario ends at $425 with one dry-run receipt after leadership changes and retries. Fix reproducible issues and rerun. Count blocked cases as incomplete. Distinguish Zoke checkpoints from native SDK resume.
6. Keep JavaScript in place pending review. Recommend an engine based on test evidence and maintenance cost. Commit and push completed non-sensitive work to this branch. Keep private logs, credentials and databases local. Do not merge into main.

Leave visual design to the other chat. Keep tracing, live model calls, spending and external dispatch off. Work autonomously and ask Enzo only about genuine blockers. Finish with a concise report of versions, passes, failures, blockers, the pushed commit and one recommended next step.
