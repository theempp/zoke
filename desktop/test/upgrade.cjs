// A real upgrade: installs 0.1.0 with its installer, then lets it update itself from a feed on this PC.
// CHANNEL=local uses the signed release folder instead of a server, as `npm run ship` does.
// Run test/upgrade-build.cjs first, with the same CHANNEL. Uses the separate "Zoke Test" app and removes it at the end.
const fs = require("node:fs"), path = require("node:path"), http = require("node:http"), assert = require("node:assert/strict"), { spawn, execFileSync } = require("node:child_process"), { DatabaseSync } = require("node:sqlite");
const { launch, wait, root } = require("./launch.cjs"), fake = require("./fake-provider.cjs"), { screen } = require("./capture.cjs");
const byFolder = process.env.CHANNEL === "local", folder = require("../app/channel.cjs").channel("Zoke Test"), builds = path.join(root, ".captures", byFolder ? "upgrade-local" : "upgrade"), shots = builds + "-shots", local = process.env.LOCALAPPDATA, data = path.join(process.env.APPDATA, "Zoke Test"), kept = path.join(local, "Zoke Test Installers");
const ps = (script) => execFileSync("powershell", ["-NoProfile", "-Command", script], { encoding: "utf8" }).trim();
const registry = () => {
  // A clean Windows runner may not have the per-user Uninstall key until something is installed.
  const t = ps("if (-not (Test-Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall')) { return }; Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like 'Zoke Test*' } | Select-Object DisplayVersion,InstallLocation,QuietUninstallString,UninstallString,DisplayIcon | ConvertTo-Json");
  return t ? JSON.parse(t) : null;
};
const events = () => fs.readFileSync(path.join(data, "zoke.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const run = (file, args) => new Promise((ok) => spawn(file, args, { stdio: "ignore" }).on("exit", ok));
const running = () => Number(ps("@(Get-Process 'Zoke Test' -ErrorAction SilentlyContinue).Count"));
let exe, feed = {}; const hits = [], say = (t) => console.log("ok   " + t);

const server = http.createServer((req, res) => {
  const name = path.basename(req.url.split("?")[0]), file = path.join(builds, feed.version, name); hits.push(name);
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  if (feed.fault === "tamper" && name === "latest.yml") return res.end(fs.readFileSync(file, "utf8").replace("Test notes", "Evil notes"));
  if (feed.fault === "cut" && name.endsWith(".exe")) { res.writeHead(200, { "content-length": fs.statSync(file).size }); return void fs.createReadStream(file, { end: 9e6 }).on("data", (d) => res.write(d)).on("end", () => res.destroy()); }
  const size = fs.statSync(file).size, range = /bytes=(\d+)-(\d+)/.exec(req.headers.range || "");
  if (range && !req.headers.range.includes(",")) { res.writeHead(206, { "content-range": `bytes ${range[1]}-${range[2]}/${size}`, "content-length": range[2] - range[1] + 1 }); return void fs.createReadStream(file, { start: +range[1], end: +range[2] }).pipe(res); }
  res.writeHead(200, { "content-length": size }); fs.createReadStream(file).pipe(res);
});
const listen = async () => byFolder ? fs.existsSync(folder + ".away") && fs.renameSync(folder + ".away", folder) : new Promise((ok) => server.listen(48123, "127.0.0.1", ok)), hush = async () => byFolder ? fs.renameSync(folder, folder + ".away") : new Promise((ok) => { server.close(ok); server.closeAllConnections(); });

// Offers one version, optionally damaged. In folder mode that means replacing what's in the release folder.
function offer(version, fault) {
  feed = { version, fault }; if (!byFolder) return;
  fs.rmSync(folder, { recursive: true, force: true }); const to = path.join(folder, version), setup = `Zoke-Setup-${version}.exe`; fs.mkdirSync(to, { recursive: true });
  for (const f of ["latest.yml", "latest.yml.sig", setup]) fs.copyFileSync(path.join(builds, version, f), path.join(to, f));
  if (fault === "tamper") fs.writeFileSync(path.join(to, "latest.yml"), fs.readFileSync(path.join(to, "latest.yml"), "utf8").replace("Test notes", "Evil notes"));
  if (fault === "cut") fs.truncateSync(path.join(to, setup), 9e6);
}

// Starts the installed app the way Windows does and waits until a workspace opens, however many restarts that takes.
async function start(label, ms = 90000) {
  const from = events().length; spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
  await wait(() => events().slice(from).some((e) => e.event === "workspace-open"), ms, label);
  return events().slice(from);
}
async function stop() { ps("Get-Process 'Zoke Test' -ErrorAction SilentlyContinue | ForEach-Object { $_.CloseMainWindow() | Out-Null }"); await wait(() => running() === 0, 15000, "a normal close"); }
const status = async (app) => (await app.call("status")).value;

(async () => {
  assert.equal(registry(), null, "Zoke Test is already installed"); assert.ok(!fs.existsSync(data), "Zoke Test data already exists"); assert.ok(!byFolder || !fs.existsSync(folder), "A Zoke Test release folder already exists");
  fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots, { recursive: true });
  const provider = await fake(), env = { ZOKE_PROVIDER_URL: provider.url }; await listen(); offer("0.1.0");
  let t = Date.now(); assert.equal(await run(path.join(builds, "0.1.0", "Zoke-Setup.exe"), ["/S"]), 0);
  const found = registry(); assert.equal(found.DisplayVersion, "0.1.0");
  exe = path.join(path.dirname(found.UninstallString.split('"')[1]), "Zoke Test.exe"); assert.ok(exe.startsWith(local)); assert.ok(fs.existsSync(path.join(kept, "Zoke-Setup-0.1.0.exe"))); assert.equal(running(), 0);
  say(`0.1.0 installed without admin rights in ${((Date.now() - t) / 1000).toFixed(1)} s`);

  let app = await launch(data, { exe, env }); await app.size(1440, 900);
  assert.equal((await status(app)).status, "current");
  await app.call("connect", { provider: "anthropic", key: "test-key" });
  const snap = async () => (await app.call("snapshot")).value, s = await snap(), agent = s.data.Agents[0].id;
  const project = (await app.call("saveItem", { kind: "Projects", item: { name: "Kept project", detail: "Must survive every update" } })).value.id;
  const id = (await app.call("send", { prompt: "Work to keep", project, recipient: agent, files: [] })).value;
  await wait(async () => (await snap()).runs.find((r) => r.id === id).stage === 2, 10000, "a draft"); await app.call("approve", { id });
  await app.page.getByLabel("Your prompt").fill("Unsent words"); await app.page.waitForTimeout(500); await app.page.screenshot({ path: path.join(shots, "1 before, 0.1.0.png") });
  const kinds = (x) => ({ data: x.data, runs: x.runs, rooms: x.rooms, board: x.board, schedule: x.schedule, drafts: x.prefs.drafts, providers: x.providers });

  offer("0.1.1");
  // An update arrives while work is running: it downloads quietly and refuses to interrupt.
  provider.mode.delay = 900; provider.mode.text = Array(14).fill("word ").join("");
  const busy = (await app.call("send", { prompt: "Long work", project, recipient: agent, files: [] })).value; await app.call("checkUpdate");
  assert.equal((await status(app)).status, "ready"); const refused = await app.call("installUpdate"); assert.equal(refused.error.code, "busy");
  await wait(async () => (await snap()).runs.find((r) => r.id === busy).stage === 2, 25000, "the running work to finish"); provider.mode.delay = 0;
  assert.equal(app.child.exitCode, null); await app.page.getByText("Update ready").waitFor(); 
  await app.close(); say("downloaded in the background during work, didn't interrupt it, and waited");
  for (const f of ["pending"]) fs.rmSync(path.join(local, "zoke-test-updater", f), { recursive: true, force: true });

  offer("0.1.1", "tamper"); app = await launch(data, { exe, env }); assert.equal((await status(app)).status, "unsigned"); assert.equal((await status(app)).version, "0.1.0"); await app.close(); say("changed manifest refused; 0.1.0 opened normally");
  offer("0.1.1", "cut"); app = await launch(data, { exe, env }); assert.equal((await status(app)).status, "failed"); assert.equal((await status(app)).version, "0.1.0"); await app.close(); say("cut-off download discarded; 0.1.0 opened normally");
  await hush(); t = Date.now(); app = await launch(data, { exe, env }); assert.equal((await status(app)).status, "offline"); const before = kinds(await snap()); assert.equal(before.runs.length, 2); assert.ok(before.board); await app.close(); say(`server unreachable: opened offline in ${app.ms} ms`); await listen();

  offer("0.1.1"); t = Date.now(); const trail = await start("the update to 0.1.1"); const took = Date.now() - t;
  assert.deepEqual(trail.map((e) => `${e.version} ${e.event}`).slice(0, 4), ["0.1.0 start", "0.1.0 installing", "0.1.1 start", "0.1.1 workspace-open"], "0.1.0 must never open the workspace");
  await wait(() => events().some((e) => e.event === "update-complete"), 15000, "the health check"); await stop();
  assert.equal(registry().DisplayVersion, "0.1.1");
  app = await launch(data, { exe, env }); await app.size(1440, 900); assert.equal((await status(app)).version, "0.1.1"); assert.deepEqual(kinds(await snap()), before, "saved data is identical");
  assert.ok(Object.values((await snap()).prefs.drafts).includes("Unsent words"), "unsent text survives");
  assert.match(await app.page.locator(".topline .signature").evaluate((e) => getComputedStyle(e, "::after").content), /0\.1\.1/); await app.page.screenshot({ path: path.join(shots, "2 after, 0.1.1.png") });
  await screen(app.page, "Settings"); await app.page.screenshot({ path: path.join(shots, "3 settings, 0.1.1.png") }); await app.close();
  const db = new DatabaseSync(path.join(data, "zoke.sqlite"), { readOnly: true }); assert.equal(db.prepare("PRAGMA user_version").get().user_version, 4); assert.equal(db.prepare("SELECT x FROM upgrade_4").get().x, "migrated"); db.close();
  say(`one launch took 0.1.0 to 0.1.1 in ${(took / 1000).toFixed(1)} s: new interface, new backend, migrated database, same data`);

  offer("0.1.2"); t = Date.now(); const back = await start("the rollback", 120000); await wait(() => events().at(-1).version === "0.1.1", 10000, "0.1.1");
  assert.ok(back.some((e) => e.version === "0.1.2" && e.event === "start-failed")); assert.ok(back.some((e) => e.event === "rollback")); assert.ok(back.some((e) => e.event === "data-restored")); assert.ok(!back.some((e) => e.version === "0.1.2" && e.event === "workspace-open"));
  await new Promise((r) => setTimeout(r, 5500)); await stop(); assert.equal(registry().DisplayVersion, "0.1.1");
  app = await launch(data, { exe, env }); assert.equal((await status(app)).version, "0.1.1"); assert.equal((await status(app)).status, "current", "the broken version isn't offered again"); assert.deepEqual(kinds(await snap()), before, "data is back as it was"); await app.close();
  say(`a broken 0.1.2 undid itself in ${((Date.now() - t) / 1000).toFixed(1)} s and isn't offered again`);

  offer("0.1.0"); app = await launch(data, { exe, env }); assert.equal((await status(app)).status, "current"); assert.equal((await status(app)).version, "0.1.1"); await app.close(); say("an older version on the server is ignored");
  await run(path.join(path.dirname(exe), "Uninstall Zoke Test.exe"), ["/S", "/currentuser"]); await wait(() => !fs.existsSync(exe) && !registry(), 30000, "uninstall");
  assert.ok(fs.existsSync(path.join(data, "zoke.sqlite")), "uninstalling keeps your data"); await wait(() => !fs.existsSync(kept), 10000, "saved installers to go"); say("uninstalled; the app is gone and the user's data is kept");
  fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(path.join(local, "zoke-test-updater"), { recursive: true, force: true }); if (byFolder) fs.rmSync(folder, { recursive: true, force: true }); else await hush(); provider.close(); process.exit(0);
})().catch((e) => { console.error("FAIL", e.stack.split("\n").slice(0, 14).join("\n")); try { console.error(events().slice(-14).map((x) => JSON.stringify(x)).join("\n")); } catch {} process.exit(1); });
