const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const programs = ["isolation", "permissions", "identities", "supplier", "smoke", "switch"];
const nested = ["remembered", "drafts"];

function full(ready, run) {
  const rows = Object.fromEntries([...programs, ...nested].map(name => [name, "blocked"]));
  for (const name of programs) {
    if (!ready()) break;
    const result = run(name);
    if (!result) continue;
    const ok = result.status === 0 && !result.error;
    rows[name] = ok ? "passed" : "failed";
    if (name === "supplier") {
      const lines = result.stdout.split(/\r?\n/);
      for (const child of nested) {
        if (!lines.includes("QA start " + child)) break;
        if (!lines.includes("QA passed " + child)) {
          if (!ok) rows[child] = "failed";
          break;
        }
        rows[child] = "passed";
      }
    }
  }
  const states = Object.values(rows);
  return { rows, code: states.includes("failed") ? 1 : states.includes("blocked") ? 2 : 0 };
}
module.exports = full;

if (require.main === module) {
  process.chdir(require("node:path").join(__dirname, ".."));
  function execute(args, timeout) {
    const result = spawnSync(process.execPath, args, { encoding: "utf8", timeout });
    process.stdout.write(result.stdout || "");
    process.stderr.write(result.stderr || "");
    if (result.error) console.error(result.error.message);
    return result;
  }
  function ready() {
    if (process.platform !== "win32" || process.versions.node.split(".")[0] !== "26" ||
        process.env.ZOKE_OFFLINE !== "1") {
      console.error("Requires disconnected Windows guest, Node 26 and ZOKE_OFFLINE=1");
      return false;
    }
    return execute(["tools/offline-probe.cjs"], 20000).status === 0;
  }
  function run(name) {
    const file = "tests/" + name + ".cjs";
    if (!fs.existsSync(file)) return null;
    if (["smoke", "switch"].includes(name) && execute(["-e",
      "require('playwright').chromium.launch({channel:'chrome',timeout:90000}).then(b=>b.close())"
    ], 100000).status !== 0) return null;
    console.log("Running", name);
    // Four accounts each exercise the Inbox and Board in two browser tabs.
    return execute([file], name === "smoke" ? 360000 : 120000);
  }
  const { rows, code } = full(ready, run);
  console.log(JSON.stringify(rows));
  process.exitCode = code;
}
