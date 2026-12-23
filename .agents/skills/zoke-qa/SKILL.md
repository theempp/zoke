---
name: zoke-qa
description: Use to reproduce Zoke bugs and verify responsive UI, accessibility, keyboard interaction, prototype behavior, permissions and app regressions after changes.
---

# Zoke QA

Identify branch, changed behavior and expected result. For parity checks use private/create3/PC-check.md if present. Verify Node, Playwright and Chrome launch separately. If playwright-browser-qa is absent, use the installed Playwright API directly with a fresh browser context, service workers blocked and routes restricted to the fixture origin. Otherwise apply the helper locally and use repo Playwright scripts for repeatable checks. For a private run, smoke-test a blank page locally, block external requests and collect page errors. Use the Playwright connector for interactive inspection when available. Use browser control for manual checks if automation is unavailable. Report missing runs.

- Prototype only — run `node test.cjs` from a disposable copy of private/create3 containing the candidate try.html and harness under the repo so Playwright resolves and captures stay private. For Windows file URLs use Node pathToFileURL on the absolute path in the copy. If the harness is absent, test directly. Even after a passing harness, exercise all eight tiles at 320, 390, 900 and 1440 px. Assert caption and thumbnail match, arrows change selection and wrap, Escape restores focus to the selected tile, edited name survives Create and Edit, and reset clears changes. Check for unexpected network calls.
- UI — inspect screenshots at mobile and desktop sizes, check overflow, clipping, contrast, reduced motion, Tab and Shift+Tab order, visible focus, Enter/Space, Escape and focus restoration. Check console errors. Verify outcomes after actions, including disabled or denied paths. Supplement automated coverage manually.
- App — run `npm test` for isolation, permissions, smoke and account switching. On the backend use tests/README.md for the required isolated npm run test:full pass. Never count direct execution of drafts or remembered as coverage. For Home also run `node tests/home.cjs` where present (320/390/860/1440). Otherwise check the available UI directly and identify branch gaps. Use fixture accounts. Avoid overwriting tracked captures. For engine work follow zoke-engineering isolation first.

Record command, environment, expected versus actual, pass/fail/blocked and private evidence. Fix within scope and rerun failing cases plus related regressions.
