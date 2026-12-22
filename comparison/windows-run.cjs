const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const path = require("node:path");
const dir = "private/comparison";
fs.mkdirSync(dir, { recursive: true });
const env = {
  ZOKE_OFFLINE: "1", OPENAI_AGENTS_DISABLE_TRACING: "1",
  PATH: path.dirname(process.execPath) + ";C:\\Windows\\System32;C:\\Windows",
  // Let Playwright find the staged Chrome in this guest only.
  LOCALAPPDATA: path.resolve("tools"),
};
for (const key of ["SystemRoot","WINDIR","TEMP","TMP","USERPROFILE","APPDATA",
  "PROGRAMDATA","PROGRAMFILES","PROGRAMFILES(X86)","COMSPEC","PATHEXT"])
  if (process.env[key]) env[key] = process.env[key];
function run(...args) {
  console.log("Running", ...args);
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit", timeout: 300000 });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
run("comparison/windows-probe.cjs");
run("-e", "const g=require('./comparison/guard.cjs');g.guard();console.log(g.verify())");
if (process.argv[2] === "probe") process.exit(0);
const baseline = ["isolation", "permissions", "smoke", "switch"].map(n => "tests/" + n + ".cjs");
assert.equal(require("../package.json").scripts.test, baseline.map(f => "node " + f).join(" && "));
for (const file of baseline) run(file);
run("comparison/suite.cjs");
