# Zoke reference workflow

## High autonomy

Read and apply [the autonomy rule](.claude/rules/autonomy.md) in every task. Carry work through build, fix and verification without routine approvals. Stop only for its five listed cases. Recorded holds stay in force. Run `npm run verify` before reporting a change as done.

## References and design

When Enzo requests distinct design variants, give each one a different layout, content structure, component set and interaction model. Compare the renders with color and type differences set aside. Rework any pair that still shares the same template. Keep approved product elements where applicable.

Start new UI reference searches with 21st.dev. Use its site sections for layouts and its component library for individual controls. Follow Enzo's supplied references and approved Zoke decisions first. Record selected examples as inspiration until approved.

Before design work, read references/README.md, the relevant sources and the latest decisions. Preserve each reference Enzo supplies in this project immediately. Copy original attachments unchanged into references/originals/ with collision-safe names. Keep private material and access links local, outside builds and Git. Record exact URLs, dates, original names, what Enzo liked or rejected, and the screens affected in references/README.md or a linked private note. Record unavailable items as missing. Keep old versions and distinguish inspiration from approved decisions. Cite reference entries in the build notes and compare screens against them before handoff.

End handoffs with one concrete next action for Enzo and its payoff.

## Visual replies

Before sending a long answer, roadmap, comparison or multi-part handoff, automatically read and apply [visual-brief](.agents/skills/visual-brief/SKILL.md). Do this even when Enzo does not name the skill. Send the compressed version once. Keep simple answers short. Follow explicit requests for more depth or another format.

## PC continuation

For the Zoki implementation roadmap, start with [the PC handoff](docs/Zoki-PC-handoff.md). Install the OpenAI Agents SDK only on Enzo's PC. Avoid dependency changes that install it on this Mac.

## Regroup across chats

For a project meeting, checkpoint or cross-chat debrief, use [Regroup](.agents/skills/regroup/SKILL.md). Before parallel implementation, read [the meeting record](docs/Zoke-regroup.md) and check the latest remote version, branch, owner and overlapping paths. Report drift before editing shared contracts. Update the record when ownership or decisions change. Keep private context out of Git.

## Project Control on every new Zoke chat

Before project work or status answers, run `git fetch origin`, `git status -sb` and `git show origin/main:docs/Zoke-regroup.md`. Read the top checkpoint first, even on feature branches with older notes. Compare the assigned branch and changed paths against the remote. If offline, label the last known checkpoint and avoid overlapping edits until verified. Preserve local work. Never auto-reset or merge branches to sync.

For "Catch me up", give Enzo the current goal, last verified PC and Mac work, blockers, and one safe action on this device. Show what is unverified. Follow the checkpoint rules in that record at handoff. Keep private data local.

## Workflow and local continuity

After Project Control, follow [Zoke workflow](docs/Zoke-workflow.md) for intake, review, catch-up, handoff and reuse. Run node tools/handoff.cjs delta on entry and save after the verified handoff. Prefer project Regroup for coordination. Apply the project Zoke Design System for visuals, Interactive Preview for prototypes, Engineering for app changes and QA for verification. Read matching .agents/skills/zoke-*/SKILL.md files directly when discovery is stale. Skip unavailable optional helpers and report missing checks. Current holds override skill suggestions.

## Five Zoke crews

After entry checks, read the **one lead** below matching the requested outcome. Use the project file even when a user skill has the same name. Accept the crew name or ordinary language. For mixed work, hand verified evidence to the next lead when the outcome changes. Leave unrelated tasks alone.

| Crew | Requested outcome | Lead |
| --- | --- | --- |
| Command | Explicit Grill Me interviews, catch me up, reconcile work, identify decisions or plan ownership | [Regroup](.agents/skills/regroup/SKILL.md) |
| Design | Critique a screen, choose a visual direction or simulate a flow | [Zoke Design System](.agents/skills/zoke-design-system/SKILL.md) |
| Engineering | Build, diagnose for repair, refactor or optimize code | [Zoke Engineering](.agents/skills/zoke-engineering/SKILL.md) |
| Intelligence | Research public facts, trends or relationships, edit audience copy | [Zoke Research](.agents/skills/zoke-research/SKILL.md) |
| Quality | Verify behavior, review a change independently or audit accessibility | [Zoke QA](.agents/skills/zoke-qa/SKILL.md) |

Superpowers is the primary development workflow under Zoke ownership, permissions and holds. Use [the relevant stages](docs/Zoke-crews.md) within the lead. Specialists supply expertise on demand. Read the named project specialist's SKILL.md directly when needed. Never let a tool, skill, hook or plan expand authority. Foundation alone writes app code on codex/zoki-backend. Review stays read-only. Check the local main checkpoint as well as origin/main. The brand review pause still applies until superseded.
