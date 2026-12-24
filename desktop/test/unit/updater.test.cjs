const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { generateKeyPairSync, sign } = require("node:crypto"), { EventEmitter } = require("node:events"), yaml = require("js-yaml"), { Updater, newer, secure } = require("../../app/updater.cjs");
const { privateKey, publicKey } = generateKeyPairSync("ed25519"), other = generateKeyPairSync("ed25519"), pem = publicKey.export({ type: "spki", format: "pem" });
const manifest = (version) => Buffer.from(yaml.dump({ version, files: [{ url: `Zoke-Setup-${version}.exe`, sha512: "abc" }], releaseNotes: "Notes" }));

function make({ version = "0.1.0", next = "0.1.1", key = privateKey, feed = "https://updates.test", served, offline, broken } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zoke-up-")), installers = path.join(dir, "installers"); fs.mkdirSync(installers);
  const calls = [], bytes = manifest(next), engine = Object.assign(new EventEmitter(), {
    checkForUpdates: async () => ({ updateInfo: served || yaml.load(bytes.toString()) }), downloadUpdate: async () => { calls.push("download"); if (broken) throw Error("cut"); }, quitAndInstall: () => calls.push("install") });
  const u = new Updater({ version, dir, installers, engine, release: { feed, publicKey: pem }, parse: yaml.load, log: (e) => calls.push(e), emit: () => {}, launch: (f, a) => calls.push(["launch", path.basename(f), a]), now: () => u.clock ?? 0,
    fetch: async (url) => { if (offline) throw Error("offline"); return new Response(url.endsWith(".sig") ? sign(null, bytes, key).toString("base64") : bytes); } });
  return { u, calls, dir, installers };
}
const boot = (u, skipped = new Promise(() => {})) => u.boot({ show: () => {}, skipped, backup: () => "backup.sqlite" });

test("versions compare by number and pre-releases sit below", () => { assert.ok(newer("0.1.10", "0.1.9")); assert.ok(!newer("0.1.0", "0.1.0")); assert.ok(!newer("0.0.9", "0.1.0")); assert.ok(newer("1.0.0", "1.0.0-beta")); assert.ok(!newer("1.0.0-beta", "1.0.0")); });
test("only https, or a test feed on this PC", () => { assert.ok(secure("https://a.b/")); assert.ok(secure("http://127.0.0.1:80/")); assert.ok(!secure("http://a.b/")); assert.ok(!secure("http://127.0.0.1.evil.com/")); });
test("a signed newer version installs before the workspace opens", async () => { const { u, calls } = make(); assert.equal(await boot(u), true); assert.deepEqual(calls, ["download", "installing", "install"]); assert.equal(u.read().installing.backup, "backup.sqlite"); });
test("a signature from another key is refused before any download", async () => { const { u, calls } = make({ key: other.privateKey }); assert.equal(await boot(u), false); assert.equal(u.state.status, "unsigned"); assert.deepEqual(calls, ["bad-signature"]); });
test("a download that differs from the signed manifest is refused", async () => { const { u, calls } = make({ served: { version: "0.1.1", files: [{ url: "Zoke-Setup-0.1.1.exe", sha512: "evil" }] } }); assert.equal(await boot(u), false); assert.deepEqual(calls, ["manifest-mismatch"]); });
test("offline, same version and older versions just open", async () => { for (const [o, s] of [[{ offline: true }, "offline"], [{ next: "0.1.0" }, "current"], [{ next: "0.0.9" }, "current"]]) { const { u, calls } = make(o); assert.equal(await boot(u), false); assert.equal(u.state.status, s); assert.ok(!calls.includes("download")); } });
test("an interrupted download keeps the current version and can be retried", async () => { const { u } = make({ broken: true }); assert.equal(await boot(u), false); assert.equal(u.state.status, "failed"); u.engine.downloadUpdate = async () => {}; await u.stage(); assert.equal(u.state.status, "ready"); });
test("the user can skip a slow download", async () => { const { u, calls } = make(); u.engine.downloadUpdate = () => new Promise(() => {}); assert.equal(await boot(u, new Promise((r) => setTimeout(r, 20))), false); assert.ok(!calls.includes("install")); });
test("background staging never restarts, and overlapping checks run once", async () => { const { u, calls } = make(); await Promise.all([u.stage(), u.stage(), u.stage()]); assert.deepEqual(calls, ["download"]); assert.equal(u.state.status, "ready"); });
test("an install that didn't take is reported, retried twice, then paused", async () => {
  const { u } = make();
  for (let i = 0; i < 2; i++) { assert.equal(await boot(u), true); assert.equal(u.settle(() => {}), "failed"); }
  assert.match(u.state.message, /didn't install/); u.clock = 1000; assert.equal(await boot(u), false); u.clock = 7 * 3600e3; assert.equal(await boot(u), true);
});
test("a version that keeps failing to start is rolled back with its data and not offered again", async () => {
  const { u, calls, dir, installers } = make({ version: "0.1.1", next: "0.1.1" }); fs.writeFileSync(path.join(installers, "Zoke-Setup-0.1.0.exe"), "x");
  u.write({ installing: { from: "0.1.0", to: "0.1.1", backup: "b.sqlite" } });
  assert.equal(u.settle(() => {}), "trial"); assert.equal(u.settle(() => {}), "trial"); assert.equal(u.settle(() => {}), "rollback");
  assert.deepEqual(calls.at(-1), ["launch", "Zoke-Setup-0.1.0.exe", ["--updated", "/S", "--force-run"]]);
  const back = make({ next: "0.1.1" }); fs.copyFileSync(path.join(dir, "update.json"), path.join(back.dir, "update.json"));
  let restored; assert.equal(back.u.settle((f) => (restored = f)), "clean"); assert.equal(restored, "b.sqlite"); assert.equal(await boot(back.u), false); assert.ok(!back.calls.includes("download"));
  back.u.healthy(); assert.match(back.u.state.message, /went back to 0\.1\.0/); assert.deepEqual(back.u.read(), { blocked: ["0.1.1"] });
});
test("without the previous installer it doesn't loop", () => { const { u } = make({ version: "0.1.1" }); u.write({ installing: { from: "0.1.0", to: "0.1.1", starts: 2 } }); assert.equal(u.settle(() => {}), "stuck"); });
test("a healthy start clears the trial", () => { const { u } = make({ version: "0.1.1" }); u.write({ installing: { from: "0.1.0", to: "0.1.1" } }); u.settle(() => {}); u.healthy(); assert.deepEqual(u.read(), {}); });
