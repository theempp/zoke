# Zoke

AYZO2 local prototype for a workspace where people create AI teammates, learn as they work and follow progress in a shared project feed.

## Current status

**Local sample v0.4** · [Workspace](http://127.0.0.1:4371/) · [Download page draft](http://127.0.0.1:4371/index.html) · [Verification](tests/README.md)

Run `npm start` with Node 26 on this Mac. The server listens only on 127.0.0.1. Opening the HTML directly no longer runs the workspace. On first start it creates four fictional accounts and saves generated credentials in `private/zoke/logins.json`. Keep that file and `private/zoke/zoke.sqlite` local. Both are ignored by Git. No old browser data is imported.

Use Settings → Sign out before switching users. Tabs in one browser profile share a session. Use separate browser profiles for simultaneous sessions. Search is under Projects. Settings can restart setup or reset only the signed-in sample. Keep all data fictional. Anyone with access to this Mac account can read the test logins and database.

The server accepts specific owner commands and rejects whole-workspace replacements. In a group chat, **Team access** shows the current coordinator, quote access and Chief’s summary preference. Choose a leader and **Simulate leader actions** to generate separate requests. Open each in Inbox to approve or decline. An approval can be revoked or used once for an exact local dry run within one hour. No money, posts or email leave the app.

Fifteen decisions are recorded. Enzo chose group chat with optional team saving. Collaborative is the default. Users can switch to Team leader and choose a member, switch to Chief, or return to Collaborative at any time. Team leaders can assign tasks, coordinate agents and request revisions independently. They must get user approval before spending money, publishing anything or contacting anyone outside the team. When leadership changes, the new leader inherits the conversation, assignments, progress and pending decisions automatically. The former leader stays as a regular team member. The 47 guide scenarios are separate from the browser smoke tests. Live agents, shared data, installers and pilots are on hold.

## Documents

- [Workspace and agent feed](docs/workspace-brief.md) covers onboarding, Chief and four private workspaces.
- [Planning checkpoint](docs/AYZO2%20planning%20checkpoint.md) records the fifteen decisions and open questions.
- [Guide comparison](docs/AYZO2%20guide%20comparison.md) walks through a fictional clothing brand project.
- [Grok guide index](docs/AYZO2%20Grok%20guide%20index.md) pairs 47 examples with proposed tests.
- [Migration audit and visual references](docs/migration-audit.md) identifies candidates for later reuse.

These documents preserve earlier planning stages. Historical references to app files and commit IDs refer to the separate AYZO repository.

## Working files

[Setup and test plan](docs/test-plan.md) · [Design reference library](references/README.md)

## Offline engine comparison

[Comparison setup and evidence](comparison/README.md) describes the isolated supplier rehearsal. Run `npm run compare` for the policy checks, paired replays and browser tests. The SDK run reports blocked if its local dependency is unavailable. The comparison leaves the regular workspace and its saved accounts separate.
