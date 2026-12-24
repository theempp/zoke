# Zoke for Windows: build checklist

Branch `codex/zoke-desktop`, from `b5e28cd`. Tick an item only after its check has run.

## Rules in force

- The approved preview is the design contract: `docs/refined-home` at `d4beb4f`, index.html SHA-256 `35bde02c…4d1e89`.
- No notch, overlay, floating or always-on-top UI.
- No push, public release, paid call or private upload without Enzo's authorization.
- Foundation's uncommitted supplier ledger in the `3289` worktree stays untouched.
- Signing keys never enter the repository, the app or logs.

## Decisions

- Electron 45, not Tauri: the Zoki backend is CommonJS on `node:sqlite` and runs in Electron unchanged. Tauri would need a bundled Node sidecar.
- Claude goes through the official Anthropic SDK. Providers stay off until a key is added.
- Update signing (Ed25519) is separate from Authenticode.

## Progress

- [x] Isolated worktree
- [x] Electron 45.8.2 runs `node:sqlite` with backup, and Windows encrypted storage
- [x] Baseline screenshots of the approved preview
- [x] Shell: window, single instance, saved bounds, shutdown
- [x] Storage: migrations, backup, recovery, export
- [x] Zoki bridge: projects, teams, approvals, permissions
- [x] Provider and run engine: stream, cancel, retry
- [x] Refined UI on real data, notch removed
- [x] Schedule execution and missed runs
- [x] Settings
- [x] Installer `Zoke-Setup.exe`
- [x] Signed updates applied before the workspace opens
- [x] Rollback, offline, bad signature and interrupted download
- [x] Installed-app end-to-end test
- [x] Two-version upgrade with data intact
- [x] Visual comparison at the listed sizes and scales
- [x] GitHub Actions workflow written. Remote runs were not verified.
- [x] Install, developer and release guides
- [x] Signed release folder on this PC, and one ship command
- [x] Real Zoke updated from 0.1.1 to 0.1.2 through that folder

## Windows checkpoint, 24 December 2026

The desktop source at `f34662d` matched the remote desktop branch. The installed app uses the local signed release folder. The Start menu launch upgraded 0.1.1 to 0.1.2 before the workspace opened, logged completion and reopened on 0.1.2. All five installed-app test groups passed with separate test data and a stand-in provider. The isolated upgrade test checked saved data. The fresh installation had no existing user data.

## Waiting on Enzo

- [ ] Hosting for public downloads (this PC doesn't need it)
- [ ] Windows certificate (Authenticode)
- [ ] A real provider key: only the stand-in provider has been used
- [ ] Approval for a public release
- [ ] Rights to the bundled photos before a public release

## Not checked

- Windows 10, several monitors, real notifications, the native file and export windows
- The repository's older `tests/smoke.cjs`: Chrome's tab crashes partway on this PC. No file it covers was changed.
