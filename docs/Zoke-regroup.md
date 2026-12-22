# Zoke team checkpoint · 22 December 2026

Start with the three saved snapshots below. Run `git fetch origin` and use `git show <commit>:<path>` to read across branches without switching the current checkout. Check newer commits before implementing.

| Work | Branch and commit | Read |
| --- | --- | --- |
| Home, avatars and controls | codex/zoke-home-study · 54a86a6 | docs/Zoke-controls-PC-handoff.md |
| Team, Board, Resume, Review and Handoff | codex/pc-screens-1-5-checkpoint · 4e36340 | docs/Zoke-PC-screens-1-5.md |
| Permissions, persistence and recovery | codex/zoki-backend · e623fd0 | docs/Zoki-PC-handoff.md and docs/Zoki-backend-checkpoint.md |

The design notes describe decisions and proposals. Check the actual implementation before claiming a feature works. The backend and Home branches share the four Zoke skills and Visual Brief. The Windows comparison is separate. Keep the SDK isolated on the PC. Private prototypes, source collections and local evidence stay outside Git.

The PC checkout on main had nine pre-existing edits at handoff. Preserve them. Start implementation in a separate worktree after choosing a base. For parallel work agree on one owner per file and share branch names, commit hashes and test results before integration.

## First decision

When Enzo appoints a new leader, should the switch happen immediately or after a brief confirmation explaining the authority change? Either way, preserve tasks, history and pending decisions. Revoke former leadership authority when the switch takes effect. A conversation handoff alone does not appoint a leader.
