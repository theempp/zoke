# Zoke on this PC
@AGENTS.md

- `.claude/rules/autonomy.md` governs when to stop. `.claude/settings.json` hooks enforce the hard limits.
- Finish every change with `/verify` (`npm run verify`). Fix failures and rerun until it passes.
- Turn a repeated mistake into a permanent check with `/learn`.
- `.agents/skills` is canonical. `.claude/skills` holds short entry points to it. When a lead names a helper that is not listed, read `.claude/archive/skills/<name>/SKILL.md` if present, otherwise report it missing.
