// The one command that ships a revision to the copies of Zoke on this PC. Uploads nothing and leaves nothing running.
//   npm run ship -- "What changed"          raises the last number
//   npm run ship -- minor "What changed"    or major, or an exact x.y.z
// Raises the version, runs the checks, builds, signs, then publishes to the release folder with one rename.
// If any step fails, the version and changelog go back and installed copies see nothing.
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto"), { execSync, spawn } = require("node:child_process"), yaml = require("js-yaml");
const { verified, newer } = require("../app/updater.cjs"), { channel, latest } = require("../app/channel.cjs");
const root = path.join(__dirname, ".."), pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
// Virus scanners briefly hold new files open, which makes a rename fail for a moment.
async function rename(from, to) { for (let i = 0; ; i++) try { return fs.renameSync(from, to); } catch (e) { if (i > 20 || !["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e; await pause(250); } }

async function stage({ dir, version, folder, publicKey }) {
  const setup = `Zoke-Setup-${version}.exe`, temp = path.join(folder, `.staging-${version}-${process.pid}`), target = path.join(folder, version);
  fs.mkdirSync(folder, { recursive: true });
  if (fs.existsSync(target)) throw Error(`${version} is already in the release folder.`);
  const top = latest(folder); if (top && !newer(version, top)) throw Error(`The release folder already has ${top}.`);
  try {
    fs.mkdirSync(temp);
    for (const f of [setup, "latest.yml", "latest.yml.sig"]) fs.copyFileSync(path.join(dir, f), path.join(temp, f));
    // Checked on the copies, so a bad disk or a full one can't publish a damaged release.
    const manifest = fs.readFileSync(path.join(temp, "latest.yml")), info = yaml.load(manifest.toString("utf8")), hash = createHash("sha512").update(fs.readFileSync(path.join(temp, setup))).digest("base64");
    if (!verified(manifest, fs.readFileSync(path.join(temp, "latest.yml.sig"), "utf8"), publicKey)) throw Error("The signature doesn't verify.");
    if (info.version !== version || info.files[0].url !== setup || info.files[0].sha512 !== hash) throw Error("The manifest doesn't describe this installer.");
    await rename(temp, target);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  // A fixed name for installing by hand. Installed copies don't use it, so trouble here doesn't undo the release.
  const fixed = path.join(folder, "Zoke-Setup.exe");
  try { fs.copyFileSync(path.join(target, setup), fixed + ".part"); await rename(fixed + ".part", fixed); } catch (e) { console.warn(`${version} is published, but ${fixed} couldn't be replaced (${e.code}).`); }
  return { target, fixed };
}
module.exports = { stage };

if (require.main === module) (async () => {
  const { release, raise, signingKey } = require("./release.cjs"), args = process.argv.slice(2), kind = /^(patch|minor|major|\d+\.\d+\.\d+)$/.test(args[0]) ? args.shift() : "patch", notes = args.join(" ").trim();
  const signing = signingKey(); if (!signing.key) throw Error("The update-signing key is missing, so nothing can be shipped.");
  // Only this process needs the key; the checks and the interface build don't get it.
  const env = { ...process.env }; delete env.ZOKE_UPDATE_KEY;
  const saved = ["package.json", "package-lock.json", "CHANGELOG.md"].map((f) => [path.join(root, f), fs.readFileSync(path.join(root, f))]), out = path.join(root, ".captures", "ship-" + process.pid), started = Date.now();
  const check = (name) => new Promise((ok, no) => { let log = ""; const p = spawn("npm run " + name, { cwd: root, env, shell: true }); for (const s of [p.stdout, p.stderr]) s.on("data", (d) => (log += d)); p.on("exit", (code) => { if (code) return no(Error(`${name} failed, so nothing was shipped.\n${log.slice(-2500)}`)); console.log("ok   " + name); ok(); }); });
  // On exit rather than in a catch, so Ctrl+C or a closed terminal also puts the version back.
  let shipped = false; for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => process.exit(1));
  process.on("exit", () => { if (!shipped) for (const [f, bytes] of saved) fs.writeFileSync(f, bytes); fs.rmSync(out, { recursive: true, force: true }); });
  const version = raise(kind, notes); console.log(`Shipping ${version}`);
  execSync("npm run build", { cwd: root, env, stdio: "pipe" });
  const results = await Promise.allSettled(["typecheck", "lint", "test", "test:app"].map(check)), bad = results.find((r) => r.status === "rejected"); if (bad) throw bad.reason;
  const { dir } = await release({ version, feed: "local", ...signing, out, quiet: true });
  const { target, fixed } = await stage({ dir, version, folder: channel("Zoke"), publicKey: signing.publicKey }); shipped = true;
  console.log(`Shipped ${version} in ${Math.round((Date.now() - started) / 1000)} s. Installed copies update the next time they start.\n  Release:   ${target}\n  Installer: ${fixed}\n  SHA-256:   ${createHash("sha256").update(fs.readFileSync(fixed)).digest("hex")}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
