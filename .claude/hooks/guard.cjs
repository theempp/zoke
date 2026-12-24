// Claude Code hooks: node guard.cjs pre|post|stop, with the hook JSON on stdin.
// Decisions are logged to .claude/state/guard.jsonl. Commands and secrets are never logged.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync, spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
const stateDir = path.join(root, ".claude", "state");
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe", maxBuffer: 1 << 28 });
const deny = (rule, reason) => ({ decision: "deny", rule, reason });
const ask = (rule, reason) => ({ decision: "ask", rule, reason });

const SECRETS = [
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["API key", /\bsk[-_](?:[a-z]+-)*[A-Za-z0-9_-]{24,}/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ["AWS key", /\bAKIA[0-9A-Z]{16}\b/],
  ["Google key", /\bAIza[0-9A-Za-z_-]{35}/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ["Telegram token", /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
];
const PRIVATE = /^(?:private|references\/(?:originals|private)|\.venv)(?:\/|$)|(?:^|\/)\.env(?!\.example$)(?:\.[^/]*)?$|^references\/local-links\.md$/;

function findSecret(text) {
  for (const [i, line] of text.split("\n").entries())
    for (const [kind, pattern] of SECRETS) if (pattern.test(line)) return { kind, line: i + 1 };
}

function changedFiles(cwd = root) {
  const list = (...args) => git(cwd, ...args).split("\0").filter(Boolean);
  return [
    ...new Set([
      ...list("diff", "HEAD", "--name-only", "--no-renames", "--relative", "-z"),
      ...list("ls-files", "-o", "--exclude-standard", "-z"),
    ]),
  ].sort();
}

// Returns the reasons the current changes must not be committed.
function scanChanges(cwd = root) {
  const top = git(cwd, "rev-parse", "--show-toplevel").trim();
  const problems = [];
  for (const file of changedFiles(top)) {
    const full = path.join(top, file);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
    if (PRIVATE.test(file)) problems.push(file + " is private and must stay out of git");
    const hit = findSecret(fs.readFileSync(full, "utf8"));
    if (hit) problems.push(`${file}:${hit.line} looks like a ${hit.kind}`);
  }
  // Staged text can differ from the file on disk.
  const added = git(top, "diff", "--cached", "--no-ext-diff").split("\n").filter((l) => l[0] === "+");
  const staged = findSecret(added.join("\n"));
  if (staged && !problems.length) problems.push(`the staged diff contains a ${staged.kind}`);
  return problems;
}

function fingerprint() {
  const hash = createHash("sha256").update(git(root, "rev-parse", "HEAD"));
  for (const file of changedFiles()) {
    const full = path.join(root, file);
    hash.update("\0" + file + "\0");
    if (fs.existsSync(full) && fs.statSync(full).isFile()) hash.update(fs.readFileSync(full));
  }
  return hash.digest("hex");
}

const branch = () => git(root, "branch", "--show-current").trim();
const ownedElsewhere = (file) =>
  ["server.cjs", "policy.cjs"].includes(file) && branch() !== "codex/zoki-backend";

// Splits shell text into simple commands, each a list of words. Heredoc bodies are data.
function parse(text) {
  text = text.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3");
  const commands = [];
  let words = [], word = "", open = false, quote = "";
  const endWord = () => { if (open) words.push(word); word = ""; open = false; };
  const endCommand = () => { endWord(); if (words.length) commands.push(words); words = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = "";
      else {
        if (quote === '"' && c === "$" && text[i + 1] === "(") {
          const end = text.indexOf(")", i);
          commands.push(...parse(text.slice(i + 2, end < 0 ? undefined : end)));
        }
        word += c;
      }
    } else if (c === "'" || c === '"') { quote = c; open = true; }
    else if (c === "\\" && text[i + 1] === "\n") i++;
    else if (/[;&|\n(){}`]/.test(c)) endCommand();
    else if (/\s/.test(c)) endWord();
    else { word += c; open = true; }
  }
  endCommand();
  return commands;
}

const WRAPPERS = /^(?:sudo|command|exec|env|nohup|time|xargs|then|do|else|if|while|!|rtk|bypass|npx|&)$/;
function strip(words) {
  let i = 0;
  while (i < words.length) {
    if (WRAPPERS.test(words[i]) || /^\w+=/.test(words[i]) || (i && words[i][0] === "-")) i++;
    else if (words[i] === "timeout") {
      i++;
      while (i < words.length && /^-|^\d/.test(words[i])) i++;
    } else break;
  }
  return words.slice(i);
}

function resolve(target, cwd) {
  let t = target.replace(/^~(?=$|[\\/])|^\$HOME|^\$env:USERPROFILE/i, os.homedir());
  if (process.platform === "win32") t = t.replace(/^\/([a-z])(?=\/|$)/i, "$1:/");
  return path.resolve(cwd, t);
}
const relative = (full, from = root) => path.relative(from, full).replaceAll("\\", "/");

function checkCommand(text, cwd, depth = 0) {
  let result;
  for (const raw of parse(text)) {
    const [exe = "", ...args] = strip(raw);
    const name = path.basename(exe.replaceAll("\\", "/")).toLowerCase().replace(/\.(?:exe|cmd)$/, "");
    if (/^(?:cd|pushd|set-location)$/.test(name) && args[0]) {
      cwd = resolve(args[0], cwd);
      continue;
    }
    const nested = /^(?:ba|z|da)?sh$|^(?:pwsh|powershell|cmd)$/.test(name)
      ? args.slice(args.findIndex((a) => /^-\w*c\w*$|^\/c$/i.test(a)) + 1).join(" ")
      : name === "eval" ? args.join(" ") : "";
    const found = nested && depth < 3 ? checkCommand(nested, cwd, depth + 1) : checkOne(name, args, cwd);
    if (found?.decision === "deny") return found;
    result ||= found;
  }
  return result;
}

function checkOne(name, args, cwd) {
  if (name === "git") {
    while (args[0]?.[0] === "-") {
      if (args[0] === "-C") cwd = resolve(args[1] || ".", cwd);
      args = args.slice(/^-[Cc]$/.test(args[0]) ? 2 : 1);
    }
    const [sub, ...rest] = args;
    const flag = (short, long) =>
      rest.some((a) => (long && a.startsWith(long)) || (/^-\w+$/.test(a) && a.includes(short)));
    if (sub === "push" && !rest.includes("--dry-run"))
      return ask("publish", "git push publishes outside this computer. Ask Enzo first.");
    if (sub === "reset" && rest.includes("--hard"))
      return deny("discard", "git reset --hard discards uncommitted work. Run git stash push -u, then git reset --keep <ref>.");
    if (sub === "clean" && flag("f", "--force") && !flag("n", "--dry-run"))
      return deny("discard", "git clean deletes files git cannot restore. Run git stash push -u, or move them to .claude/archive.");
    if ((sub === "checkout" && (rest.includes("--") || rest.includes(".") || flag("f", "--force"))) ||
        (sub === "restore" && (!flag("S", "--staged") || flag("W", "--worktree"))) ||
        (sub === "switch" && flag("f", "--discard-changes")))
      return deny("discard", "This discards uncommitted edits. Run git stash push -- <path> instead. It has the same effect and can be undone.");
    if (sub === "stash" && /^(?:drop|clear)$/.test(rest[0]))
      return deny("discard", "Leave the stash in place and list it in the handoff.");
    if (sub === "worktree" && rest[0] === "remove" && flag("f", "--force"))
      return deny("discard", "Forced removal loses that worktree's edits. Commit or stash there, then remove it without --force.");
    if (sub === "add" && flag("f", "--force"))
      return deny("private", "Forced add bypasses .gitignore, which keeps private material out of git. Add the file normally or fix .gitignore.");
    if (sub === "commit") {
      const problems = scanChanges(cwd);
      if (problems.length)
        return deny("secret", "Commit blocked: " + problems.slice(0, 5).join("; ") + ". Remove it from the changes, then commit again.");
    }
  }
  if (/^(?:rm|rmdir|rd|del|erase|remove-item|ri)$/.test(name))
    for (const arg of args.filter((a) => a[0] !== "-")) {
      const file = relative(resolve(arg, cwd));
      const holdsRoot = file === "" || /^(?:\.\.\/?)+$/.test(file) || /^\*/.test(file);
      if (holdsRoot || PRIVATE.test(file) || /^\.git(?:\/|$)|^\.claude\/archive(?:\/|$)/.test(file))
        return deny("irrecoverable", (file || "The repository") + " cannot be restored from git. Move it to a dated folder under .claude/archive instead.");
    }
  if (process.platform === "darwin" && /^(?:npm|pnpm|yarn|bun)$/.test(name) && args.some((a) => a.startsWith("@openai/agents")))
    return deny("sdk", "The OpenAI Agents SDK belongs only on Enzo's PC. Leave dependencies unchanged on this Mac.");
  if (/^(?:npm|pnpm|yarn|bun)$/.test(name) && args.includes("publish"))
    return ask("publish", "Publishing a package is public. Ask Enzo first.");
  if (/^(?:vercel|netlify|wrangler|fly|flyctl|firebase|supabase|stripe)$/.test(name) && !/^(?:--?version|--?help|-v|-h)$/.test(args[0] || ""))
    return ask("deploy", name + " can deploy, change live data or spend money. Ask Enzo first.");
  if (name === "gh" && (/^(?:create|merge|comment|close|reopen|edit|delete|review|upload|run|set|fork|ready)$/.test(args[1]) ||
      (args[0] === "api" && args.some((a) => /^(?:-X|--method|-f|-F|--field|--raw-field|--input)/.test(a)))))
    return ask("publish", "This changes GitHub for other people. Ask Enzo first.");
  if (/^(?:curl|wget|invoke-restmethod|invoke-webrequest|irm|iwr)$/.test(name)) {
    const writes = args.some((a) => /^(?:-d|--data.*|-F|--form.*|-T|--upload-file|--json|--post-.*|-body|-infile)$/i.test(a) && a !== "-f") ||
      args.some((a) => /^-?X?(?:POST|PUT|PATCH|DELETE)$/i.test(a.replace(/^--(?:request|method)=/, "")));
    const remote = args.some((a) => /^(?:https?:\/\/)?[\w.-]+\.\w{2,}(?:[/:]|$)/.test(a) && !/^(?:https?:\/\/)?(?:127\.0\.0\.1|localhost)(?:[/:]|$)/.test(a));
    if (writes && remote) return ask("external", "This sends data to an outside service. Ask Enzo first.");
  }
  if (name === "node" && args.some((a) => /telegram-pc[\\/](?!offline\.test\.mjs)[\w-]+\.mjs$/.test(a)))
    return ask("external", "The Telegram bridge can send live messages. Use offline.test.mjs, or ask Enzo first.");
}

function checkEdit(input, cwd) {
  const file = relative(resolve(input.file_path || input.notebook_path || "", cwd));
  if (file.startsWith("../") || path.isAbsolute(file)) return;
  const list = path.join(root, "docs/crew-sources.json");
  const pins = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, "utf8")) : [];
  if (pins.some((source) => Object.hasOwn(source.files, file)))
    return deny("pinned", file + " is a pinned upstream copy. Put the Zoke-specific change in the lead skill that calls it.");
  if (file.startsWith("references/originals/") && fs.existsSync(path.join(root, file)))
    return deny("original", "Original references stay unchanged. Save a new file with a different name.");
  if (ownedElsewhere(file))
    return deny("owner", file + " is owned by Foundation on codex/zoki-backend. Deliver a failing case and a proposed diff to that branch.");
  const text = [input.content, input.new_string, input.new_source, ...(input.edits || []).map((e) => e.new_string)].filter(Boolean).join("\n");
  const hit = findSecret(text);
  if (hit && spawnSync("git", ["check-ignore", "-q", file], { cwd: root }).status !== 0)
    return deny("secret", `Line ${hit.line} of the new text looks like a ${hit.kind}. Read it from the environment or keep it under private/.`);
}

function pre({ tool_name: tool, tool_input: input = {}, cwd = root }) {
  if (/^(?:Bash|PowerShell)$/.test(tool)) return checkCommand(String(input.command || ""), cwd);
  if (/^(?:Edit|MultiEdit|Write|NotebookEdit)$/.test(tool)) return checkEdit(input, cwd);
  if (/^mcp__(?!ccd_)/.test(tool) && /(?:send|post|publish|reply|invite)/i.test(tool.split("__").pop()))
    return ask("external", "This tool can send something to other people. Ask Enzo first.");
}

function syntaxError(full) {
  if (!fs.existsSync(full)) return;
  if (/\.json$/.test(full)) {
    try { JSON.parse(fs.readFileSync(full, "utf8")); } catch (e) { return e.message; }
    return;
  }
  const run = /\.[cm]?js$/.test(full)
    ? spawnSync(process.execPath, ["--check", full], { encoding: "utf8" })
    : /\.py$/.test(full)
      ? spawnSync(process.platform === "win32" ? "python" : "python3",
        ["-c", "import ast,sys;ast.parse(open(sys.argv[1],encoding='utf8').read())", full], { encoding: "utf8" })
      : null;
  if (run?.status) return run.stderr.trim().split("\n").slice(-6).join("\n");
}

const marker = (session) => path.join(stateDir, "edited-" + String(session).replace(/[^\w-]/g, ""));

function post({ tool_input: input = {}, session_id: session, cwd = root }) {
  const full = resolve(input.file_path || input.notebook_path || "", cwd);
  const file = relative(full);
  if (file.startsWith("../") || path.isAbsolute(file)) return;
  if (spawnSync("git", ["check-ignore", "-q", file], { cwd: root }).status !== 0) {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(marker(session), "");
  }
  const error = syntaxError(full);
  if (error) return { decision: "block", rule: "syntax", reason: `${file} no longer parses. Fix it before continuing.\n${error}` };
}

// Blocks once per stop, so an unfixable failure can still be reported.
function stop({ session_id: session, stop_hook_active: again }) {
  if (again || !fs.existsSync(marker(session)) || !changedFiles().length) return;
  const stamp = path.join(stateDir, "verified");
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8") === fingerprint()) return;
  return { decision: "block", rule: "unverified", reason: "Files changed since the last passing verification. Run npm run verify, fix any failure and rerun. If it cannot pass, report which checks are failing or blocked." };
}

function log(mode, tool, result) {
  fs.mkdirSync(stateDir, { recursive: true });
  const file = path.join(stateDir, "guard.jsonl");
  if (fs.existsSync(file) && fs.statSync(file).size > 200_000) fs.renameSync(file, file + ".old");
  fs.appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), mode, tool, decision: result.decision, rule: result.rule }) + "\n");
}

function main(mode) {
  let result, event = {};
  try {
    event = JSON.parse(fs.readFileSync(0, "utf8"));
    result = { pre, post, stop }[mode](event);
  } catch (error) {
    // A broken guard must not silently allow, and must not lock out its own repair.
    result = mode === "pre" ? ask("guard-error", "The guard failed: " + error.message + ". Fix .claude/hooks/guard.cjs.") : undefined;
    if (mode !== "pre") process.stderr.write("guard " + mode + " failed: " + error.message + "\n");
  }
  if (!result) return;
  log(mode, event.tool_name, result);
  console.log(JSON.stringify(mode === "pre"
    ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: result.decision, permissionDecisionReason: result.reason } }
    : { decision: "block", reason: result.reason }));
}

module.exports = { pre, scanChanges, changedFiles, fingerprint, ownedElsewhere, syntaxError, findSecret, root, stateDir };
if (require.main === module) main(process.argv[2]);
