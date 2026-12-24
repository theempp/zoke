// One command that proves the current changes. Usage: npm run verify [-- --visual [base-ref]]
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const guard = require("../.claude/hooks/guard.cjs");

const { root, stateDir } = guard;
const node = process.execPath;
const python = process.platform === "win32" ? "python" : "python3";
const args = process.argv.slice(2);
if (args.length && args[0] !== "--visual") {
  console.error("Unknown option " + args[0] + ". Use npm run verify, or npm run verify -- --visual [base-ref].");
  process.exit(2);
}

const logs = path.join(stateDir, "verify");
const stamp = path.join(stateDir, "verified");
fs.mkdirSync(logs, { recursive: true });
fs.rmSync(stamp, { force: true });

const before = guard.fingerprint();
const changed = guard.changedFiles();
const steps = [
  ["setup", node, "--test", "tools/setup.test.cjs"],
  ["crews", node, "--test", "tools/crews.test.cjs"],
  ["handoff", node, "tools/handoff.test.cjs"],
  ["crew-pilot", node, "--test", "tools/crew-pilot/test.cjs"],
  ["public-trends", python, "-B", "tools/test_public_trends.py"],
  ["telegram-offline", node, "--test", "tools/telegram-pc/offline.test.mjs"],
  ["comparison-policy", node, "--test", "comparison/policy.test.cjs"],
  ["isolation", node, "tests/isolation.cjs"],
  ["permissions", node, "tests/permissions.cjs"],
  ["smoke", node, "tests/smoke.cjs"],
  ["switch", node, "tests/switch.cjs"],
];
if (args[0] || changed.some((f) => /^(?:preview\/|server\.cjs|policy\.cjs)/.test(f)))
  steps.push(["visual", node, "tools/visual.cjs", args[1] || "HEAD"]);

function run([name, exe, ...rest]) {
  return new Promise((done) => {
    const started = Date.now();
    let output = "";
    const child = spawn(exe, rest, { cwd: root, timeout: 120_000 });
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const finish = (status) => {
      fs.writeFileSync(path.join(logs, name + ".log"), output);
      done({ name, status, output, seconds: Math.round((Date.now() - started) / 1000), rerun: [exe === node ? "node" : exe, ...rest].join(" ") });
    };
    child.on("error", (e) => { output += e.message; finish("BLOCKED"); });
    child.on("close", (code, signal) => {
      if (signal) output += "\nStopped after 120 seconds";
      finish(code === 0 ? "pass" : "FAIL");
    });
  });
}

function staticChecks() {
  const problems = guard.scanChanges();
  for (const file of changed) {
    if (guard.ownedElsewhere(file)) problems.push(file + " belongs to Foundation on codex/zoki-backend");
    const error = guard.syntaxError(path.join(root, file));
    if (error) problems.push(file + " does not parse: " + error);
  }
  return { name: "static", status: problems.length ? "FAIL" : "pass", output: problems.join("\n"), seconds: 0, rerun: "npm run verify" };
}

(async () => {
  const results = [staticChecks(), ...(await Promise.all(steps.map(run)))];
  for (const r of results) console.log(r.status.padEnd(8), r.name, r.seconds + "s");
  const bad = results.filter((r) => r.status !== "pass");
  for (const r of bad)
    console.log(`\n${r.status} ${r.name}\n${r.output.trim().split("\n").slice(-15).join("\n")}\nNext: fix the cause, then run: ${r.rerun}\nFull log: .claude/state/verify/${r.name}.log`);
  const visual = results.find((r) => r.name === "visual");
  if (visual?.status === "pass") console.log("\n" + visual.output.trim());
  console.log(`\n${results.length - bad.length}/${results.length} passed, ${changed.length} changed files`);
  if (bad.length) process.exitCode = 1;
  else if (guard.fingerprint() !== before) {
    console.log("Files changed while the checks ran. Rerun npm run verify.");
    process.exitCode = 1;
  } else fs.writeFileSync(stamp, before);
})();
