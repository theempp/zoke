# Zoke workflow audit | PC | 22 December 2026

**First fix the test selection gap.** The same instruction to run npm test gives different assurance depending on the branch. The Stage A handoff separately records identity and supplier results. A passing default run alone cannot establish those results.

## Evidence and repeatable check

Run from the project root after fetching origin.

    node tools/workflow-audit.cjs HEAD origin/codex/zoki-backend codex/zoki-backend

This reads committed Git trees without switching branches or running their code. It compares project skill folders and literal test paths in the default command. It excludes fixture.cjs. Follow imports and nested runners before treating a flag as missing coverage. Browser, comparison and Telegram checks outside tests/*.cjs need separate review.

| Snapshot | Project skills | Tests outside the direct default list |
| --- | --- | --- |
| main 5deb87f | regroup, visual-brief | None. All four present are listed |
| Backend published 536a948 and local 5809efc | visual-brief plus Zoke design system, engineering, interactive preview and QA | drafts, identities, remembered, supplier |

Both default commands name isolation, permissions, smoke and switch. The backend has eight candidate suites. Its local tip is three commits ahead of publication. The shared checkpoint still names 74bba5a as the restart point. Preserve the worktrees. The backend handoff records offline API evidence only. Mac, UI, integration, SDK and deployment holds remain.

The PC has 45 top-level user skill files under ~/.agents/skills and 17 under ~/.codex/skills, plus two in this checkout. Regroup appears at both project and user scope. Prefer the project instructions for Zoke. These counts exclude nested system and plugin catalogs. The session also exposes workflow, design, research, document, testing and deployment plugins. This was a static inventory and targeted workflow review, not a runtime certification of every plugin.

## Four sources and what to adopt

See the [local research index](../references/README.md) for original links and evidence. Names below describe suggested behaviors. No slash commands were registered.

| Source | Already available | Useful change |
| --- | --- | --- |
| Valeri | Computer use and browser guidance | When a person must act, give the visible control, one action and the expected result. Resume by verifying the screen. Keep private fields out of notes. |
| Saif | Regroup, visual-brief and unslop | For a short catch-up give only changes since the last verified point. For a handoff save branch, commit, local edits, evidence, holds and next action. Use unslop for a requested polish pass after checking approved references. |
| Zac | Skill creator, Firecrawl and branch-specific QA | Capture repeated successful work. Reuse one existing skill first. Test a proposed improvement on a normal case, a failure and a case where it should stay inactive. |
| Saraev | Codex, skill discovery, developer docs, security review tools and plugin creation | Start with a relevant official example and verify locally. Add a bridge only if an actual second environment needs it. The transcript names six categories despite the eleven-tool headline. |

## Recommended order of work

1. **Verification.** On the PC backend branch, define a separate offline full run with all eight suites in the existing isolated environment. Keep the quick run available. List each suite as passed, failed or blocked. A skipped required suite prevents a full pass. Keep simulated delivery, browser results and live behavior separate.
2. **Portability.** Review the four backend skill files independently of application code. Check their referenced helpers first. For example, zoke-qa mentions playwright-browser-qa, absent from this session catalog. Document the direct Playwright fallback. Compare the two Regroup copies before consolidating. Avoid merging branches to copy instructions.
3. **Intake and planning.** Start with the project checkpoint and branch owner. Set one observable success condition and one failure case. For research, save the original source privately and distinguish caption, slide, transcript and inference. Use a public embed if a carousel caption omits the content.
4. **Build and review.** Choose one primary workflow. Use investigation for unknown causes, a focused patch for bounded fixes and a design review for visible changes. Avoid stacking multiple style or compression skills. Check layout, keyboard use, reduced motion and denied actions where applicable. Keep comparison fixtures and Telegram offline checks separate from live activity.
5. **Handoff and learning.** Record the exact revision, command, observed result, untested paths and next owner. For a repeatable win, record trigger, inputs, steps, failure recovery and proof. Compare time and corrections over three comparable tasks before making it a default. Retire a duplicate only after checking both devices.

### Pilot scorecard

Track required suites explicitly accounted for (target 8/8 on this backend revision), unexplained skill differences between active branches (target zero), and handoffs requiring a second clarification. Measure these before adding another tool. No efficiency gain has been measured yet.
