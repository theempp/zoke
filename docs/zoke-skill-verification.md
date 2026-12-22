# Zoke skill verification on Mac

22 December 2026 · codex/zoke-home-study · Node 26.8.1 · Playwright 1.66.1 · Chrome

Four independent contexts received ordinary tasks without skill names. Each reported the instructions it read and concrete work. This tests automatic selection under AGENTS.md. It cannot isolate catalog matching from instruction-based file reads.

| Task | Observed Zoke skills | Evidence |
| --- | --- | --- |
| Improve Home while preserving approved visuals | Design System | Compared Home capture with the approved sheet and identified repeated flower icons. Used aizo-ui-critique. |
| Exercise a private Create Agent prototype | Design System → Interactive Preview → QA | Used a disposable copy and Playwright Browser QA. All eight selections opened the enlarged view. Create, Edit and Reset passed. |
| Test the picker on mobile and desktop with a keyboard | Design System, Interactive Preview, QA | At 320, 390, 900 and 1440 px checked visible focus, arrow wrap, Enter, Space, Escape focus return and overflow in Chrome. |
| Investigate permission enforcement | Engineering → QA | Traced the server policy check before persistence. Permission fixtures passed for four accounts including denial, delegation, races and revocation. |

## Repeat the checks

Use the task column alone in separate contexts with read-only product files, fictional data and disposable captures. Record the selected skills and observable outcomes. For the picker follow the local prototype procedure in zoke-qa. Missing private files mean that scenario is unverified. Use references/README.md (Home and approved default avatars), docs/home-study.md and docs/avatars/README.md for visual comparisons.

Run `npm test` and `node tests/home.cjs` where present. Both passed on this branch, including 12 directed isolation pairs, 12 browser switches and Home at 320, 390, 860 and 1440 px. These runs cover local simulations only. Check connector access separately on each machine. Keep account details and private artifacts out of Git.

After the routing edits, a fifth fresh context planned carrying picker identity into Home with reduced motion and permission enforcement. It read all four Zoke skills, Visual Brief, packaged Impeccable with its animation reference and Playwright Browser QA. It identified the profile save boundary and proposed tests for denied writes and reduced motion. This was a planning check only.
