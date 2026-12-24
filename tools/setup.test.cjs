// Checks the Claude Code setup: guard decisions, hook wiring, skill anatomy and links.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");
const guard = require("../.claude/hooks/guard.cjs");

const root = guard.root;
const read = (file) => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const bash = (command, cwd = root) => guard.pre({ tool_name: "Bash", tool_input: { command }, cwd });
const write = (file_path, content = "x") => guard.pre({ tool_name: "Write", tool_input: { file_path, content }, cwd: root });
const token = "ghp_" + "a1B2".repeat(9); // Assembled so this file does not trip the scan.

const cases = {
  deny: [
    "git reset --hard origin/main", "git -C . reset --hard", "git clean -fdx", "git checkout -- AGENTS.md", "git checkout .",
    "git restore AGENTS.md", "git stash drop", "git add -f private/notes.md", "cd docs && git clean -f",
    "rm -rf private", "rm -rf ./private/zoke", "cd private && rm -rf zoke", "rm .env", "rm -rf .", "rm -rf *", "rm -rf ..",
    "Remove-Item -Recurse references/originals", 'bash -c "git reset --hard"', 'echo "$(git clean -fd)"', "git status; git reset --hard HEAD~1",
    "git push && git reset --hard",
  ],
  ask: [
    "git push", "git push origin main --force", "git -C ../AYZO2-command push", "timeout 40 git push", "rtk bypass git push", "npm publish",
    "gh pr create --fill", "gh pr merge 3", "gh api -X POST repos/a/b/issues", "vercel --prod", "npx wrangler deploy",
    "curl -X POST https://api.example.com/send", "curl -d a=b example.com/x", "node tools/telegram-pc/launch.mjs",
  ],
  allow: [
    "git status -sb", "git fetch origin", "git reset --soft HEAD~1", "git restore --staged AGENTS.md", "git checkout main", "git clean -nd",
    "git push --dry-run", "git stash push -u", 'git log --grep "git push"', 'echo "git reset --hard"', "cat <<'EOF'\ngit push\nEOF\n",
    "npm test", "npm run verify", "gh pr view 3", "gh api repos/a/b", "vercel --version", "rm -rf docs/tmp", "rm private-notes.txt", "rm .env.example",
    "curl http://127.0.0.1:4371/ -d a=b", "curl https://example.com/file", "node tools/telegram-pc/offline.test.mjs",
  ],
};
for (const [expected, commands] of Object.entries(cases))
  test("guard decides to " + expected, () => {
    for (const command of commands) assert.equal(bash(command)?.decision || "allow", expected, command);
  });

test("every denial names a next step", () => {
  for (const command of cases.deny) assert.match(bash(command).reason, /Run|Move|Commit|Leave|Add/, command);
});

test("guard protects pinned, original, owned and secret content", () => {
  assert.equal(write(".agents/skills/no-ai-slop/SKILL.md").rule, "pinned");
  assert.equal(write(path.join(root, ".agents/skills/grill-me/SKILL.md")).rule, "pinned");
  assert.equal(write("docs/note.md", "key " + token).rule, "secret");
  assert.equal(write("private/note.md", "key " + token), undefined);
  assert.equal(write("docs/note.md"), undefined);
  assert.equal(write(path.join(os.tmpdir(), "x.txt"), token), undefined);
  const branch = execFileSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(write("server.cjs")?.rule, branch === "codex/zoki-backend" ? undefined : "owner");
});

test("outside sends ask first and session tools do not", () => {
  assert.equal(guard.pre({ tool_name: "mcp__abc__PostComment" }).decision, "ask");
  assert.equal(guard.pre({ tool_name: "mcp__abc__SearchEntities" }), undefined);
  assert.equal(guard.pre({ tool_name: "mcp__ccd_session_mgmt__send_message" }), undefined);
});

// Runs a copy of the guard in a throwaway repository, through stdin like Claude Code does.
test("commit, syntax and stop hooks work end to end", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-"));
  const git = (...args) => execFileSync("git", args, { cwd: dir, stdio: "pipe" });
  const hook = (mode, event) => {
    const input = typeof event === "string" ? event : JSON.stringify({ session_id: "s1", cwd: dir, ...event });
    const r = spawnSync(process.execPath, [path.join(dir, ".claude/hooks/guard.cjs"), mode], { input, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout && JSON.parse(r.stdout);
  };
  const commit = () => hook("pre", { tool_name: "Bash", tool_input: { command: "git add . && git commit -m x" } });
  try {
    fs.mkdirSync(path.join(dir, ".claude/hooks"), { recursive: true });
    fs.copyFileSync(path.join(root, ".claude/hooks/guard.cjs"), path.join(dir, ".claude/hooks/guard.cjs"));
    fs.writeFileSync(path.join(dir, ".gitignore"), ".claude/state/\n");
    git("init", "-b", "main");
    git("add", ".");
    git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-m", "fixture");

    assert.equal(hook("stop", {}), "");
    const file = path.join(dir, "a.cjs");
    fs.writeFileSync(file, "const = 1");
    assert.match(hook("post", { tool_name: "Write", tool_input: { file_path: file } }).reason, /no longer parses/);
    fs.writeFileSync(file, "const a = 1;");
    assert.equal(hook("post", { tool_name: "Write", tool_input: { file_path: file } }), "");
    assert.equal(commit(), "");

    assert.equal(hook("stop", {}).decision, "block");
    assert.equal(hook("stop", { stop_hook_active: true }), "");
    assert.equal(hook("stop", { session_id: "read-only" }), "");
    const copy = require(path.join(dir, ".claude/hooks/guard.cjs"));
    fs.writeFileSync(path.join(dir, ".claude/state/verified"), copy.fingerprint());
    assert.equal(hook("stop", {}), "");
    fs.writeFileSync(file, "const a = 2;");
    assert.equal(hook("stop", {}).decision, "block", "a stale pass must not count");

    fs.writeFileSync(file, `const a = "${token}";`);
    const denied = commit().hookSpecificOutput;
    assert.equal(denied.permissionDecision, "deny");
    assert.match(denied.permissionDecisionReason, /a\.cjs:1 looks like a GitHub token/);
    git("add", ".");
    fs.writeFileSync(file, "const a = 1;");
    assert.equal(commit().hookSpecificOutput.permissionDecision, "deny", "staged text is scanned too");

    assert.equal(hook("pre", "not json").hookSpecificOutput.permissionDecision, "ask");
    const log = fs.readFileSync(path.join(dir, ".claude/state/guard.jsonl"), "utf8");
    assert.match(log, /"rule":"secret"/);
    assert.ok(!log.includes(token));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("settings run the guard for each event", () => {
  const { hooks } = JSON.parse(read(".claude/settings.json"));
  for (const [event, mode] of [["PreToolUse", "pre"], ["PostToolUse", "post"], ["Stop", "stop"]])
    assert.ok(hooks[event][0].hooks[0].command.endsWith('/.claude/hooks/guard.cjs" ' + mode), event);
});

test("every skill has the full anatomy and working links", () => {
  const sections = ["When to use", "Inputs and access", "Sequence", "Validation", "Output", "Approval boundaries", "Missing or stale data", "Reruns"];
  for (const name of fs.readdirSync(path.join(root, ".claude/skills"))) {
    const text = read(`.claude/skills/${name}/SKILL.md`);
    assert.ok(text.startsWith(`---\nname: ${name}\ndescription: Use `), name);
    const found = [...text.matchAll(/^## (.+)\n(?=\S)/gm)].map((m) => m[1]);
    assert.deepEqual(found, sections, name);
    for (const [, link] of text.matchAll(/\]\((\.\.[^)]+)\)/g))
      assert.ok(fs.existsSync(path.join(root, ".claude/skills", name, link)), name + " " + link);
  }
});

test("the autonomy rule is loaded by both agents and stays narrow", () => {
  assert.match(read("AGENTS.md"), /\(\.claude\/rules\/autonomy\.md\)/);
  assert.match(read("CLAUDE.md"), /^@AGENTS\.md$/m);
  const rule = read(".claude/rules/autonomy.md");
  assert.ok(!rule.startsWith("---"), "a paths filter would stop it loading in every session");
  assert.equal(rule.match(/^\d\. \*\*/gm).length, 5);
  assert.match(rule, /Autonomy never lifts a hold/);
  assert.ok(read(".claude/rules/learnings.md").match(/^- /gm).length <= 15);
});
