# Zoke work map

Enzo chose two chat sections on 24 December 2026. The five crews still own their disciplines. Separate chats organize decisions. They do not isolate files or change permissions.

| Surface | Zoke · Visuals | Zoke · Tool & Backend |
| --- | --- | --- |
| Desktop tool | Quick, setup, board, review, interaction prototypes | Personal agents, teams, skills, resources, routing, execution and receipts |
| Social app | Profiles, feed, publishing flows | Identity, relationships, posting, moderation and privacy |
| Website | Pages, brand, demos and signup flow | Forms, attribution, entitlements and delivery |
| Owner dashboard | Charts, filters, alerts and controls | Access, metric definitions, budgets, audit history and recovery |

These are ownership areas, not feature commitments. Keep social features out of the desktop tool. Use the visual chat for design decisions and keep private prototypes isolated. Foundation alone writes production app code on codex/zoki-backend, including approved UI wiring. Quality reviews independently. Current holds apply.

For a change crossing lanes, record the surface, user action, inputs, visible success, denied or failed state, recovery, owner and decision status. Example — approving a task shows one receipt. A stale approval changes nothing and offers a refresh. A prototype demonstrates the states. Engineering owns enforcement.

## Tool priorities for discussion

Offline Foundation b5e28cd already covers project assignments, task access and refreshed decisions. The desktop choices simulate work. Neither establishes live execution or measured savings.

**Proposed promise** — Give Quick a recurring job once. Get a result you can check, correct and repeat without rebuilding the team.

1. **First useful job.** Turn approved project notes into a brief showing changes, conflicts and the next decision, each linked to evidence. Missing evidence stays unknown. Decide who needs this most and what they do manually today.
2. **Repeat safely.** Save sources, tools, output and limits after confirmation. Recheck permissions on every run. Reuse unchanged inputs only while current and authorized. Show changes since the last accepted result. Never repeat a completed side effect.
3. **Spend less per accepted result.** Start with a local comparison. Skip the model when nothing changed. Use one capable worker for a clear task. Escalate conflicting evidence to a stronger reviewer only within the approved cap. Compare solo and team outcomes against the same manual job.
4. **Make failure cheap.** Plan for expired connections, interrupted jobs, duplicate events, cancellation, undo and a Windows restart. Decide what stays local, what can leave, retention and deletion before connecting services.
5. **Measure value.** Count correct first attempts, corrections, missed facts, permission errors, time to accepted result and total cost including retries divided by accepted results. Record failed spend even with zero successes. Set price and speed targets after a baseline. Existing learning gates and separate evaluation and trial permissions still apply.

## Proposed automation order

- Codex owns the work record and verifies outcomes. Use deterministic checks for routine comparisons. Reserve Claude Code for one bounded independent review such as finding missing failure cases in a short sanitized specification. Check available models and remaining usage first. Avoid sending the whole repository.
- First Grok Bot candidate — summarize only approved revision events. Second candidate — flag conflicting decisions with source references. Third — flag repeated retries or a cost spike using totals alone. Add each only if it beats a simple rule.
- After separate authorization, start with a fictional event. Use an event ID, revision, lane, approved summary and source reference. Ignore repeats and stale revisions. Verify completion separately from delivery. Require a reviewed return path, spending cap, stop switch and failed delivery log before enabling two-way updates. Never trigger on the bot's own reply.
- Grok Bot routine triggers support webhooks. No direct Codex connection or background service has been verified. No external access granted here.
