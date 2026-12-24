---
paths:
  - ".claude/skills/**"
  - ".agents/skills/**"
---

# Skill rules

- Every `.claude/skills/*/SKILL.md` has these sections: When to use, Inputs and access, Sequence, Validation, Output, Approval boundaries, Missing or stale data, Reruns. `tools/setup.test.cjs` enforces this.
- Edit the instructions in `.agents/skills`. Keep the `.claude/skills` entry point short and never copy the body into it.
- On branches with `docs/crew-sources.json`, the files it lists are pinned upstream copies. The guard denies edits. The same eight sections apply to them through the lead that calls them.
- Add a skill only when a second task needs it. Move unused ones to `.claude/archive/skills`.
