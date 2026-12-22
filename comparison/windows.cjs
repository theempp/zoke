// Run inside a disposable Windows VM with its virtual NIC removed.
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { probe } = require("./isolation.cjs");
const path = require("node:path");
const fs = require("node:fs");

assert.equal(process.platform, "win32", "Requires a Windows guest");
assert.equal(process.versions.node.split(".")[0], "26", "Use Node 26");
process.chdir(path.join(__dirname, ".."));
const keep = new Set("systemroot windir comspec path pathext temp tmp userprofile appdata localappdata programdata programfiles programfiles(x86) programw6432 homedrive homepath".split(" "));
for (const key of Object.keys(process.env))
  if (!keep.has(key.toLowerCase())) delete process.env[key];
process.env.ZOKE_OFFLINE = "1";
process.env.OPENAI_AGENTS_DISABLE_TRACING = "1";

function run(script) {
  console.log(script, "network probe", probe());
  const result = spawnSync(process.execPath, [script], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
const sdk = path.join(__dirname, "node_modules/@openai/agents/package.json");
console.log("Windows", require("node:os").release(), "Node", process.version,
  "SDK", fs.existsSync(sdk) ? require(sdk).version : "absent");
for (const name of ["isolation", "permissions", "identities", "supplier", "smoke", "switch"])
  run("tests/" + name + ".cjs");
run("comparison/suite.cjs");
