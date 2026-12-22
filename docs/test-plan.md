# Zoke · path to a private test

Baseline on 21 December 2026 at 997e85b. The repository began with five planning documents, 11 settled decisions and 47 proposed Grok guide tests. The older AYZO demo cannot establish Zoke readiness. Keep AYZO unchanged and Dicktator separate.

The [v0.2 browser checks](../tests/README.md) cover part of this plan. Remaining criteria below are targets for later builds.

## 1. Test team creation with one job

Use the fictional clothing launch from the [comparison](AYZO2%20guide%20comparison.md). Ask “Compare three suppliers for our first run of 50 shirts.” Start with a researcher, add a planner, ask for a short recommendation and request a revision before approval. Use fictional supplier sheets and include a missing shipping price so there is a genuine blocker.

Enzo chose a group conversation with selected agents and an optional Save team action. Measure whether someone can start without defining a hierarchy and reuse the same people for the next order. Collaborative is the default. Users can switch to Team leader and choose a member, switch to Chief, or return to Collaborative at any time.

## 2. Finish the interface against that job

| Surface | Pass condition |
| --- | --- |
| First run and profiles | Start empty or with examples, personalize Chief, ask for help, edit a profile and return without losing work. |
| + | Four ideas drawn across the workspace plus custom text. Clarify ambiguous requests only. Edit name, job and sources. Cancel creates nothing. |
| Home and inbox | One milestone per result. Steps, sources, media and replies stay in the thread. Only blockers, approvals, reminders and completion warrant alerts. |
| Projects, agents and teams | Find people by role, switch between direct and group conversations, inspect who can read a source, reuse a team and keep project conversations distinct. |
| Decisions | Resolve missing input, request changes, compare versions and approve only the current draft. Keep external action, connected app access and memory consent independent. |
| Settings and help | Manage tools, skills, permissions, reminders, media retention and revocation. Preview a redacted bug report before sharing. |
| Every screen | Test empty, loading, populated, denied, offline, retry and restored states. Check keyboard order, Escape, focus return, reduced motion, narrow and wide layouts. No dead controls. |

Use the [screen references](../references/README.md) and save captures with build IDs. Record intentional differences. Test with fixtures before paying for model calls.

## 3. Draft the download page alongside the first complete flow

Use the same job and actual workspace screens. Compare the [old concepts](../../AYZO/private/Purchase%20review.html) and [expanded site](../../AYZO/ayzo-web/index.html) with a page that explains the result, shows three steps and separates Mac and Windows availability. Label sample work and unreleased installers. Check mobile, desktop, keyboard, links and download states. Publish only after release approval.

## 4. Connect and verify

1. Give each of four test identities its own server-side membership and durable data. Test all 12 directed cross-account pairs against projects, messages, search, memory, notifications, attachments, thumbnails and recordings including copied URLs and revoked sessions. Require denial and verify the owner can still read.
2. Pick one provider, spend ceiling and minimum read-only source. Test a single real job after authorization. Verify claims against the source sheets. Retry a timeout without duplicate work. Deny unselected sources. Keep payments, publication and outbound messages off.
3. Run the relevant [guide scenarios](AYZO2%20Grok%20guide%20index.md) in batches. Record inputs, expected result, actual result and evidence. Prioritize isolation, missing inputs, stale approvals, retries and recovery. Do not count proposed tests as passes.
4. Package Mac and Windows separately. Verify signing, clean install, first launch, Dock or taskbar pinning, restart, upgrade, rollback and uninstall on each OS before enabling its link. Mobile and device work remain paused.

## 5. Pilot gate

Start with one authorized workspace. Record time to first useful result, unwanted access attempts, confusing steps and defects. Block expansion on any data leak, unapproved action, lost work or broken primary path. After fixes and retests, invite the other three only with explicit pilot approval. Keep a dated record per build with platform, steps, expected and actual results, evidence, severity and retest status.

## Leader approval checks before live use

Verify at the server and tool boundary that leaders can assign, coordinate and request revisions within existing access. Require the user's approval for each payment, publication and outside contact, including delegated actions. Deny missing, declined, stale or reused approvals. Change the amount, payee, audience, channel, recipient or content and verify the prior approval cannot authorize the change. Approval of a draft alone grants no external permission.


## Automatic handoff

When leadership changes, the new leader inherits the conversation, assignments, progress and pending decisions automatically. The former leader stays as a regular team member. The browser test covers local continuity. Before live use verify that the old leader loses coordination privileges immediately, their queued actions cannot bypass approval, and the new leader only gets project-scoped information. Test concurrent edits and interrupted transfers.
