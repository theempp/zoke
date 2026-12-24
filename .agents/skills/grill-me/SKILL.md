---
name: grill-me
description: Use only when explicitly asked to run Grill Me or to grill the user on a Zoke idea, plan or brief.
disable-model-invocation: true
---

# Grill Me · Command

Codex adaptation of Matt Pocock's grill-me and grilling. Use this interview only on explicit request. A mention, ordinary catch-up, design critique or planning task does not start it. Respect cancellations. Do not start a meeting or a second interview.

Use the installed grilling method for this request only. If unavailable, follow the same process below.

1. Check available project facts first, including the latest local and shared decisions. Distinguish approved constraints, proposals and missing material. If the brief is pending, say so. Never invent it.
2. Map the unresolved decisions and their dependencies. Ask a numbered round of only the questions that can be settled now. Give a recommended answer and a concrete reason for each. Phrase it so yes accepts the recommendation. Wait for answers.
3. Reconsider remaining questions after each reply. For branding, resolve audience and promise before asking about visual expression. Preserve established decisions unless explicitly reopened.
4. Summarize agreed choices and unresolved assumptions for confirmation. Stop there. This interview creates no files, approvals, designs or implementation. A request to test the interview ends after the simulated round. Never treat simulated answers as Enzo's decisions.

## Popup questions only

Always use `functions.request_user_input_async` (or an equivalent interactive choice widget) for every interview question, including follow-ups, clarifications and final confirmation. Never ask or repeat questions in chat. If widgets are unavailable, explain the limitation and pause until available.

Group related questions in a short numbered round. Put the question and a concrete reason in each title. Give 2-4 distinct, useful options. Put your recommended choice first, clearly marked "Yes (recommended)" with the actual choice spelled out. Keep alternatives specific. Allow custom answers through the built-in text field.

Wait for explicit answers. A preselection, dismissal or silence decides nothing. By default, keep the current popup pending until the user answers or explicitly pauses, skips or cancels. Do not close, replace or duplicate it, advance the interview, or send a final reply while waiting. With an asynchronous widget, use clock.sleep and renew the wait on timeout without a deadline. If the client closes the widget, present only unanswered questions again when the interview resumes. For final confirmation, summarize agreements and open assumptions first, then offer confirmation or revision in the widget. Confirmation alone never authorizes implementation.
