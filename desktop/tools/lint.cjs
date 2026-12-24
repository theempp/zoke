// Project rules that matter for safety, checked without another dependency.
const fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
const root = path.join(__dirname, ".."), problems = [], skip = new Set(["node_modules", "release", ".captures", "zoki"]);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (skip.has(e.name) || (d.endsWith("app") && e.name === "ui") ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const rules = [
  [/\.(cjs|js|tsx|ts|html|json|yml|nsh)$/, /-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-ant-[\w-]{8,}|sk-proj-[\w-]{8,}/, "looks like a secret"],
  [/(app|ui)[\\/].*\.(cjs|js|tsx|ts|html)$/, /notch|dynamic island/i, "the notch isn't part of v1"],
  [/ui[\\/].*\.(tsx|ts|html|js)$/, /\b(simulation|simulated|lorem ipsum|sample (prompt|reading|model|tool))/i, "sample or simulated copy"],
  [/app[\\/].*\.cjs$/, /nodeIntegration: true|contextIsolation: false|sandbox: false|webSecurity: false|\beval\(/, "weakens the sandbox"],
  [/\.(cjs|js|tsx)$/, /\bTODO\b|\bFIXME\b/, "unfinished work"],
];
for (const f of walk(root)) {
  const name = path.relative(root, f);
  if (name === path.join("tools", "lint.cjs")) continue;
  if (/\.cjs$/.test(f)) try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); } catch (e) { problems.push(`${name}: ${String(e.stderr).split("\n")[4]}`); }
  const text = /\.(cjs|js|tsx|ts|html|json|yml|nsh|css)$/.test(f) ? fs.readFileSync(f, "utf8") : "";
  for (const [files, bad, why] of rules) { const hit = files.test(f) && bad.exec(text); if (hit) problems.push(`${name}:${text.slice(0, hit.index).split("\n").length} ${why}: ${hit[0].slice(0, 40)}`); }
}
console.log(problems.length ? problems.join("\n") : "Lint passed"); process.exit(problems.length ? 1 : 0);
