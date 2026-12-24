// Builds three throwaway versions as "Zoke Test", signed with a key made for this run only.
//   0.1.0 the starting point · 0.1.1 a visible change and a database migration · 0.1.2 migrates, then can't start
const fs = require("node:fs"), path = require("node:path"), { generateKeyPairSync } = require("node:crypto"), { spawn } = require("node:child_process");
const root = path.join(__dirname, ".."), local = process.env.CHANNEL === "local", out = path.join(root, ".captures", local ? "upgrade-local" : "upgrade"), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const FEED = local ? "local" : "http://127.0.0.1:48123/", versions = ["0.1.0", "0.1.1", "0.1.2"];

async function one(version) {
  const { release } = require("../tools/release.cjs"), n = versions.indexOf(version), change = path.join(out, "change-" + version), swap = {};
  if (n) {
    swap["store.cjs"] = read("app/store.cjs").replace("const SCHEMA = 3;", `const SCHEMA = ${3 + n};`) + Array.from({ length: n }, (_, i) => `\nmigrations[${4 + i}] = "CREATE TABLE upgrade_${4 + i}(x); INSERT INTO upgrade_${4 + i} VALUES ('migrated')";`).join("");
    swap["ui/app.css"] = read("app/ui/app.css") + `\n.topline .signature::after{content:" ${version}";font:600 13px F1;letter-spacing:0;margin-left:8px}\n`;
  }
  if (n === 2) swap["core.cjs"] = read("app/core.cjs") + `\nCore.prototype.wake = () => { throw Error("broken build"); };\n`;
  for (const [f, text] of Object.entries(swap)) { fs.mkdirSync(path.dirname(path.join(change, f)), { recursive: true }); fs.writeFileSync(path.join(change, f), text); }
  await release({ version, feed: FEED, key: fs.readFileSync(path.join(out, "key.pem"), "utf8"), publicKey: fs.readFileSync(path.join(out, "key.pub"), "utf8"), out, quiet: true, extra: {
    notes: `Test notes for ${version}`, metadata: { name: "zoke-test", productName: "Zoke Test" }, config: { appId: "app.zoke.desktop.test", productName: "Zoke Test" },
    files: n ? [...Object.keys(swap).map((f) => "!app/" + f), { from: change, to: "app" }] : [] } });
}
if (process.argv[2]) one(process.argv[2]).catch((e) => { console.error(e); process.exit(1); });
else {
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  fs.writeFileSync(path.join(out, "key.pem"), privateKey.export({ type: "pkcs8", format: "pem" })); fs.writeFileSync(path.join(out, "key.pub"), publicKey.export({ type: "spki", format: "pem" }));
  Promise.all(versions.map((v) => new Promise((ok) => { let log = ""; const p = spawn(process.execPath, [__filename, v], { cwd: root }); p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d)); p.on("exit", (code) => { console.log(v, code ? "FAILED\n" + log.slice(-1500) : "built"); ok(code); }); }))).then((c) => process.exit(c.some(Boolean) ? 1 : 0));
}
