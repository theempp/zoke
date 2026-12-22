# Zoke PC design checkpoint · Screens 1–5 · 22 Dec 2026

Design review paused. No implementation or live tests authorized by this note. Phase one uses simple everyday workflows to explore connectors, MCP connectors and plugins. Use work tasks only when needed for testing.

## Approved decisions

1. **Team.** The + button sets up one automatic personal Chief of Staff across folders. Choose a name, avatar and color. Zoke is the default name and can be renamed. Daily routines are optional and need separate permissions. Chief gathers project needs before showing a multi-select avatar catalog. Allow unlimited specialists and group chats. Keep each project's knowledge, agents and chats separate.
2. **Board.** Start with Status, then remember the last grouping per project. Switch among Person, Work area and Status anytime. Board and Inbox show one shared request. Answering in either resolves both.
3. **Resume.** Save missing information as a question in Inbox with a badge. Only urgent questions that require Enzo personally pop up on every app opening until resolved. In the fictional bins reminder for tomorrow, answering 8 AM in Board or Inbox triggers an access recheck and one resume if allowed.
4. **Review.** Chief automatically arranges independent specialist review only for important tasks. Consider money, privacy, irreversible changes and effects on others. Ask Enzo about classification only when unsure. Routine bins reminders skip review. Review grants no permission.
5. **Handoff.** Collaboration is the default. Enzo can appoint Chief or any member at any time. Preserve history, tasks and pending decisions. Revoke the former leader's authority when leadership changes.

## Screen 5 approved decisions

Selecting a leader opens a brief confirmation naming both people and explaining the authority change. Cancel leaves leadership unchanged. On confirmation, transfer authority and keep the former leader on the team as a specialist within existing permissions. Passing a conversation alone leaves leadership unchanged.

## Recommended first milestone when work resumes

1. Fetch origin and compare the branches against docs/Zoke-regroup.md at 363a140. Choose a base in a separate worktree. Preserve local edits and keep the Windows comparison separate.
2. Trace one leadership change from the screen to saved state. Reuse the supplier example from the backend at e623fd0 because it already covers pending decisions and restart. Weekly groceries remains a proposed demo.
3. Test cancel, confirm, conversation transfer and restart. Check that tasks, history and pending decisions survive. Verify queued commands cannot use revoked authority and require fresh authorization when the actor changes.

Planning paused here. Implementation and verification are pending.
