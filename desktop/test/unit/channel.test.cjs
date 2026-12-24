const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), yaml = require("js-yaml");
const { generateKeyPairSync, sign, createHash } = require("node:crypto"), { Updater } = require("../../app/updater.cjs"), { Channel, channel, latest } = require("../../app/channel.cjs"), { stage } = require("../../tools/ship.cjs"), { release } = require("../../tools/release.cjs");
const pair = generateKeyPairSync("ed25519"), other = generateKeyPairSync("ed25519"), publicKey = pair.publicKey.export({ type: "spki", format: "pem" });
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "zoke-ch-"));
function built(version, { key = pair.privateKey, sha512, claims = version } = {}) {
  const dir = temp(), setup = `Zoke-Setup-${version}.exe`, bytes = Buffer.from("installer " + version); fs.writeFileSync(path.join(dir, setup), bytes);
  const manifest = Buffer.from(yaml.dump({ version: claims, files: [{ url: setup, sha512: sha512 || createHash("sha512").update(bytes).digest("base64") }], releaseNotes: "Notes" }));
  fs.writeFileSync(path.join(dir, "latest.yml"), manifest); fs.writeFileSync(path.join(dir, "latest.yml.sig"), sign(null, manifest, key).toString("base64")); return { dir, version, publicKey };
}
function installed(folder, version = "0.1.0") {
  const dir = temp(), calls = [], engine = new Channel({ folder, staging: path.join(dir, "updates"), parse: yaml.load, launch: (f, a) => calls.push([fs.readFileSync(f, "utf8"), ...a]) });
  return { calls, dir, u: new Updater({ version, dir, installers: path.join(dir, "installers"), engine, release: { feed: "local", publicKey }, parse: yaml.load, log: (e) => calls.push(e), emit: () => {} }) };
}
const boot = (u) => u.boot({ show: () => {}, skipped: new Promise(() => {}), backup: () => "b.sqlite" });

test("installs the newest staged version, by number, at launch", async () => {
  const folder = path.join(temp(), "Zoke"); for (const v of ["0.1.9", "0.1.10"]) await stage({ ...built(v), folder });
  const { u, calls } = installed(folder); assert.equal(await boot(u), true); assert.deepEqual(calls, ["installing", ["installer 0.1.10", "--updated", "/S", "--force-run"]]);
  assert.equal(fs.readFileSync(path.join(folder, "Zoke-Setup.exe"), "utf8"), "installer 0.1.10"); assert.deepEqual(fs.readdirSync(folder).sort(), ["0.1.10", "0.1.9", "Zoke-Setup.exe"]);
});
test("a half-staged release is never seen", async () => { const folder = temp(); await stage({ ...built("0.1.1"), folder }); fs.mkdirSync(path.join(folder, ".staging-0.1.2-1")); assert.equal(latest(folder), "0.1.1"); });
test("a missing or empty folder just opens the app", async () => { for (const f of [path.join(temp(), "gone"), temp()]) { const { u } = installed(f); assert.equal(await boot(u), false); assert.equal(u.state.status, "offline"); } });
test("a changed manifest, wrong key or changed installer is refused", async () => {
  for (const [file, status] of [["latest.yml", "unsigned"], ["latest.yml.sig", "unsigned"], ["Zoke-Setup-0.1.1.exe", "failed"]]) {
    const folder = temp(); await stage({ ...built("0.1.1"), folder }); fs.appendFileSync(path.join(folder, "0.1.1", file), file.endsWith(".sig") ? "AAAA" : "\n# x"); if (file.endsWith(".sig")) fs.copyFileSync(path.join(built("0.1.1", { key: other.privateKey }).dir, file), path.join(folder, "0.1.1", file));
    const { u, calls, dir } = installed(folder); assert.equal(await boot(u), false); assert.equal(u.state.status, status); assert.ok(!calls.some(Array.isArray)); assert.ok(!fs.existsSync(path.join(dir, "updates")));
  }
});
test("staging refuses anything wrong and leaves the folder as it was", async () => {
  const folder = temp(); await stage({ ...built("0.1.1"), folder }); const before = fs.readdirSync(folder);
  for (const [b, why] of [[built("0.1.2", { key: other.privateKey }), /signature/], [built("0.1.2", { sha512: "x" }), /describe/], [built("0.1.2", { claims: "0.1.3" }), /describe/], [built("0.1.1"), /already/], [built("0.1.0"), /already has 0\.1\.1/]]) await assert.rejects(stage({ ...b, folder }), why);
  assert.deepEqual(fs.readdirSync(folder), before);
});
test("the installer copy is cleared once the update is healthy, but kept while one is waiting", async () => {
  const folder = temp(); await stage({ ...built("0.1.1"), folder }); const { u, dir } = installed(folder), staged = path.join(dir, "updates");
  await u.stage(); assert.equal(u.state.status, "ready"); u.healthy(); assert.ok(fs.existsSync(staged)); u.set({ status: "current" }); u.healthy(); assert.ok(!fs.existsSync(staged));
});
test("the folder is outside AppData and separate per product; hosted builds still need https", async () => {
  assert.ok(!/AppData/i.test(channel("Zoke"))); assert.notEqual(channel("Zoke"), channel("Zoke Test")); await assert.rejects(release({ version: "9.9.9", feed: "http://a.b/", key: "x", publicKey }), /https/);
});
