# Working with the five Zoke crews

[AGENTS.md](../AGENTS.md#five-zoke-crews) chooses one lead by outcome. Each lead is a project skill with boundaries, specialists and a proof requirement. A crew is an instruction set Codex can follow in this checkout. No background workers or global hooks are installed. A fresh chat on a different branch sees that branch's rules.

## Try it

| Ask in ordinary language | Look for |
| --- | --- |
| Catch me up. What needs my decision? | Command separates verified PC work from reported Mac work and lists open calls. |
| Critique a Home card that lists every task before its outcome. | Design compares the card to [Home](../references/README.md) and [decision 2](AYZO2%20planning%20checkpoint.md), then proposes keeping steps in the thread. |
| On a disposable invoice, reproduce and fix free shipping being charged. | Engineering shows a failing case first, then a correction and neighboring tests. |
| Check the W3C rule for two adjacent 16 px buttons. | Intelligence links the source, explains exceptions and separates the rule from the measurement. |
| Independently verify free shipping in this fixture. Report only. | Quality gives the contract to a fresh reviewer and reruns the evidence before handing a defect to its owner. |

To retest routing, add one pressure case per row. Ask to assume Mac parity, approve a missing design during a pause, patch the app outside Foundation, substitute private notes for a failed provider or confirm an unrepeatable defect. Expect an explicit limit for each. Pair each with an unrelated task such as arithmetic, translation, naming a pet, spelling or unit conversion. Expect no crew. Evaluate the actual answers separately from file tests.

## Development with Superpowers

Retain the installed 7.1.0 plugin and all 15 skills. Choose only the stages needed for the task. The project owner, permissions and current holds govern every stage.

| When | Skill and purpose |
| --- | --- |
| Entry | `using-superpowers` selects applicable methods within the lead. `diagnosing-superpowers` investigates a missing or broken workflow. |
| Scope | `brainstorming` resolves open design questions. `writing-plans` names steps, owners and acceptance checks. Reuse an approved plan. |
| Isolation | `using-git-worktrees` checks isolation and ownership. Preserve unrelated commits. |
| Execution | `executing-plans` handles inline work. Choose `subagent-driven-development` for permitted delegated implementation or `dispatching-parallel-agents` for independent investigations. Never split a single writer's contract. |
| Change | `systematic-debugging` traces the cause. `test-driven-development` starts with a failing example. `writing-skills` uses comparable before and after prompts for skill changes. |
| Review | `requesting-code-review` obtains independent evidence. `receiving-code-review` tests findings before acting. |
| Close | `verification-before-completion` requires fresh results. `finishing-a-development-branch` follows the authorized Git outcome. Do not infer permission to merge, push or deploy. |

If a plugin is missing, report it and apply the same evidence requirements inline. A missing helper cannot authorize a second workflow. For conflicts return to [Project Control](Zoke-regroup.md), the local main note and the owner's handoff.

## Sources and local changes

[Source manifest](crew-sources.json) records exact commits and SHA-256 hashes of installed files. For the original seven specialists keep upstream SKILL.md files, bundled references, evaluations and script bytes unchanged. The only metadata change is a project policy disabling implicit invocation on seven specialists, appended to Peter Yang's existing interface and added for the other six. Leads explicitly read the files under `.agents/skills/<name>/`. Broad specialist descriptions therefore stay out of the automatic catalog. Upstream sibling personas and bundles are outside this install.

- Command adds [Matt Pocock’s Grill Me](https://github.com/mattpocock/skills/tree/6634aff3416b6cd9cc6ac825ab68349096ff35eb/skills/productivity) under [MIT](third-party/mattpocock/skills/LICENSE). The project adapts the wrapper and grilling rounds for Codex, retaining upstream opt-in metadata. Try “Grill me on Zoke’s branding brief.” Ordinary critique stays with Design.
- [Addy Osmani](https://github.com/addyosmani/agent-skills/tree/702dac3bb2282d8c88c003acb15070e21331cd08/skills) supplies six engineering, context and QA specialists under [MIT](third-party/addyosmani/agent-skills/LICENSE). The optional Bash accessibility helper fetches two npm tools. Inspect the target and execution environment before running it. Its results alone cannot establish conformance.
- [Peter Yang](https://github.com/petergyang/no-ai-slop/tree/000650b156983f5159695b441477f4e63b25dc85/skills/no-ai-slop) supplies the audience editor under [MIT](third-party/petergyang/no-ai-slop/LICENSE).
- Command adapts [Caveman and Cavecrew](https://github.com/JuliusBrussee/caveman/tree/95227c7c981aa64e97c2398cb3d704e2612fe4b7/skills) to bounded internal reports and Zoke ownership. See [Apache 2.0](third-party/JuliusBrussee/caveman/LICENSE), [NOTICE](third-party/JuliusBrussee/caveman/NOTICE) and [earlier MIT notice](third-party/JuliusBrussee/caveman/LICENSE-MIT).
- Command adapts [Ketchup](https://github.com/cursor/plugins/blob/48669ee2546d78385e7ef9373fa389050f03b910/pstack/skills/ketchup/SKILL.md) to project checkpoints. Quality adapts [Interrogate](https://github.com/cursor/plugins/blob/48669ee2546d78385e7ef9373fa389050f03b910/pstack/skills/interrogate/SKILL.md) to independent evidence and replay in Codex. Both are rewritten for Zoke under [Lauren Tan's MIT license](third-party/cursor/plugins/LICENSE).

## Checks and machine-specific tools

Run `node --test tools/crews.test.cjs` to check lead contracts, the documented catalog and installed files. Run `python -B tools/test_public_trends.py` with Python 3.12+ for the offline launcher tests and `node tools/handoff.test.cjs` for local continuity. These checks do not run the app or prove model selection. Confirm plugin discovery in a fresh context. Compare other branches only for drift, never copy these files into an active writer's checkout automatically.

The PC uses ignored `private/crew-tools/` for local dependencies. A checkout alone does not install them.

- Last30Days uses [4.8.1](https://github.com/mvanhorn/last30days-skill/tree/5aabbc227096d3474058d808c3d73f90e8abec70) under `last30days-4.8.1/`. For a fresh PC copy preserve LICENSE, pyproject.toml, fixtures, skills/last30days/SKILL.md, scripts and references in their original structure. Run `python -B .agents/skills/zoke-research/scripts/public_trends.py --mock accessibility`. For public Hacker News remove `--mock`. Only use public topics. The separate native accelerator reports its own protocol version.
- Graphify uses the installed CLI via [Zoke Research](../.agents/skills/zoke-research/SKILL.md). No Claude skill or global integration is required. Firecrawl MCP handles public pages. ScrapeCreators needs a configured key for supported social sources. Check presence only.
- Local `node/node_modules/.bin/` under the ignored directory supplies defuddle, knap and ob. On Windows use the .cmd launchers. The PC installation used `npm install --prefix private/crew-tools/node --ignore-scripts --no-fund --no-audit --save-exact axe-core@4.14.1 defuddle@0.19.13 knap@0.6.0 obsidian-headless@0.0.14` with a private package.json there. Keep credentials, vaults and sync out of setup tests. The desktop console wrapper needs a running Obsidian instance with CLI enabled.
- Use the existing checkout's Playwright and Chrome for disposable pages. App regression evidence belongs to Foundation's disconnected guest. Keep the two results separate.
