# Zoke

AYZO2 local prototype for a workspace where people create AI teammates, learn as they work and follow progress in a shared project feed.

## Current status

**Local sample v0.2** · [Workspace](preview/app.html) · [Download page draft](preview/index.html) · [Verification](tests/README.md)

Open either HTML file directly in Chrome. The landing page starts onboarding. The workspace goes straight to Home. Settings can restart setup or reset the sample. Use fictional data only. Changes stay in browser storage and may be lost if the files move.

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
