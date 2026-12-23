# Zoke reference workflow

Before design work, read references/README.md, the relevant sources and the latest decisions. Preserve each reference Enzo supplies in this project immediately. Copy original attachments unchanged into references/originals/ with collision-safe names. Keep private material and access links local, outside builds and Git. Record exact URLs, dates, original names, what Enzo liked or rejected, and the screens affected in references/README.md or a linked private note. Record unavailable items as missing. Keep old versions and distinguish inspiration from approved decisions. Cite reference entries in the build notes and compare screens against them before handoff.

End handoffs with one concrete next action for Enzo and its payoff.

## Visual replies

Before sending a long answer, roadmap, comparison or multi-part handoff, automatically read and apply [visual-brief](.agents/skills/visual-brief/SKILL.md). Do this even when Enzo does not name the skill. Send the compressed version once. Keep simple answers short. Follow explicit requests for more depth or another format.

## PC continuation

For the Zoki implementation roadmap, start with [the PC handoff](docs/Zoki-PC-handoff.md). Install the OpenAI Agents SDK only on Enzo's PC. Avoid dependency changes that install it on this Mac.

## Automatic Zoke skills

For Zoke, Zoki and AYZO2 work, read and apply every matching local SKILL.md below before its phase, even without a skill name. Resolve paths from the repository root on Mac and Windows. If the catalog has not refreshed, read the files directly.

- Visual decisions, supplied references, Home, setup, avatars, chat UI or styling → [Zoke Design System](.agents/skills/zoke-design-system/SKILL.md).
- Playable mockups, interactive comparisons or private prototypes → Design System then [Zoke Interactive Preview](.agents/skills/zoke-interactive-preview/SKILL.md).
- App code, dependencies, architecture, permissions, agent actions or engine comparisons → [Zoke Engineering](.agents/skills/zoke-engineering/SKILL.md).
- Testing, debugging, accessibility, responsive checks and verification after any implementation or prototype change → [Zoke QA](.agents/skills/zoke-qa/SKILL.md). Reproduce bugs first and retest after fixes.

Keep Visual Brief for delivery. For example, wiring avatar selection into the app uses Design System, Engineering and QA. A private picker uses Design System, Interactive Preview and QA.

At each phase inspect the current skill catalog and callable tools. Read the most relevant available supporting skill when useful. Follow project decisions over generic design defaults. Check access separately from installation. Use local equivalents below when integrations are missing and report unverified coverage. Never transfer developer permissions to product agents. Keep private content local and avoid unrelated installs, uploads or deployments.

For a workspace audit, test routing with fresh contexts when requested. Give each a task from the table in [the Mac verification notes](docs/zoke-skill-verification.md) without naming skills. Check which files it actually read and the behavior it demonstrated. A catalog entry alone does not prove activation. For duplicate supporting skills prefer a complete, locally readable package. If a connector is unavailable, use the corresponding local workflow without changing account settings.

## Project Control on every new Zoke chat

Before project work or status answers, run `git fetch origin`, `git status -sb` and `git show origin/main:docs/Zoke-regroup.md`. Read the top checkpoint first, even on feature branches with older notes. Compare the assigned branch and changed paths against the remote. If offline, label the last known checkpoint and avoid overlapping edits until verified. Preserve local work. Never auto-reset or merge branches to sync.

For "Catch me up", give Enzo the current goal, last verified PC and Mac work, blockers, and one safe action on this device. Show what is unverified. Follow the checkpoint rules in that record at handoff. Keep private data local.

## Workflow and local continuity

After Project Control, follow [Zoke workflow](docs/Zoke-workflow.md) for intake, review, catch-up, handoff and reuse. Run node tools/handoff.cjs delta on entry and save after the verified handoff. Prefer project Regroup for coordination. Apply the project Zoke Design System for visuals, Interactive Preview for prototypes, Engineering for app changes and QA for verification. Read matching .agents/skills/zoke-*/SKILL.md files directly when discovery is stale. Skip unavailable optional helpers and report missing checks. Current holds override skill suggestions.
