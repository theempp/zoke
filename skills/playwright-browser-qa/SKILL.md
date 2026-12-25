---
name: playwright-browser-qa
description: >-
  Use when you need to check a web page in a headless browser, for example a
  smoke test, mobile and desktop layout checks, or keyboard and form QA.
---
# Playwright browser QA

Check a page in a headless browser and report what passed, what failed, and what was not verified.

## Requirements
- Playwright, either the project's own install or `npx` with `--yes`, `@playwright/mcp`, `--headless`, `--isolated`.
- Open only pages you are allowed to test: local previews, staging, or public reference pages. Never submit live forms, sign in, buy anything, or post anything unless the user asked for that exact action.

## Smoke test
1. Navigate to the target URL.
2. Take an accessibility snapshot and confirm the page title.
3. Close the browser.

## Page QA
1. Navigate to the page and record its exact version or URL.
2. Check the layout at a 390px mobile width and a 1440px desktop width: no overlapping controls, readable text, and visible primary actions.
3. Keyboard: Tab through every interactive element and check that focus is visible and the order makes sense. Dialogs should trap focus, close on Escape, and return focus to the element that opened them.
4. Forms: confirm the call to action reaches the form. Test only disabled, local or sandbox forms unless the user asked to submit.
5. Check links for wrong destinations and 404s, and check that headings, alt text and labels are present.
6. Close the browser.

## Report
List the URL, version, viewports, pass or fail for each check, screenshots or snapshot paths as evidence, and any defects with steps to reproduce. Stop at approval gates and route exceptions to the coordinator.
