---
name: zoke-engineering
description: Use for Zoke app implementation, architecture, dependencies, account boundaries, agent behavior, approvals, delegation and Zoki offline engine comparisons.
---

# Zoke Engineering

## Engineering crew

Use Superpowers as the primary development workflow. For new work clarify unresolved choices and write a plan proportional to the change. For defects reproduce first, trace cause with systematic-debugging and use test-driven-development. Observe a relevant failure, make the smallest authorized correction and rerun the focused test and adjacent cases. Use verification-before-completion with fresh results.

Call api-and-interface-design for contracts, source-driven-development for library behavior and performance-optimization for measured bottlenecks. Use surgical-patch for a bounded fix, safe-refactor to preserve behavior or Ponytail for a complexity check. Keep one plan.

**Boundary** — Foundation alone edits the app on codex/zoki-backend. Elsewhere deliver a repro and proposed change, or work on a specifically authorized isolated fixture. Send independent review to Quality.

**Evidence** — Record failing input, cause, diff, commands and outcomes, including denial and recovery. For example, a repeated action must leave one receipt after a retry and restart.

Check git status, branch and package scripts. Preserve separate Windows comparison and Mac Home changes. Inspect README.md, docs/workspace-brief.md and docs/test-plan.md as relevant. Trace the UI command from preview/app.js through server.cjs and policy.cjs to persisted state and the rendered result.

For each changed action identify actor, account, allowed fields, target, approval and resulting receipt. Enforce access on the server. Deny malformed, unauthorized or cross-account commands before mutation. Keep delegation within the caller's authority. Test allowed and denied cases, stale approvals, retries and recovery as applicable. Check state and event history after denial. Use tests/fixture.cjs and tests/permissions.cjs as patterns. Run zoke-qa.

For Zoki start with docs/Zoki-PC-handoff.md. Check docs/Zoki-backend-checkpoint.md when present for branch-specific permissions, stable IDs and proposal revisions. Then check current comparison/README.md and comparison/Windows.md where present. Keep JavaScript as default. SDK only under comparison/ on Enzo's Windows PC, never on Mac or in root dependencies. Verify guest outbound blocking for parent and child and working loopback before paired replay. Use fake models, no keys, tracing or real actions. Compare both orders, events, receipts, denials and recovery. Separate blocked runs from passes and historical results from current evidence.

Use Superpowers systematic debugging or TDD for defects, Codex Security for defensive patch review, GitHub for requested repo context and openai-docs for SDK contracts. For local policy checks start with tests/permissions.cjs and tests/isolation.cjs. If remote review is unavailable, inspect the diff and run these fixtures. Report any unperformed cloud scan separately. Use Supabase, Stripe or Vercel only for tasks involving those services. Never infer product integrations from installed plugins.
