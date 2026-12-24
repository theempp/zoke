// The real Zoke, the real release folder and the real key: proves a shipped revision reaches an installed copy on restart.
//   node test/channel.cjs before     installs the newest shipped version, saves work in it and leaves it open
//   npm run ship -- "…"              ship the next revision while it's open
//   node test/channel.cjs after      checks it wasn't interrupted, restarts it, compares all saved data, then removes what "before" added
// Uses Zoke's normal data folder, because that's where an updated copy reopens. Refuses to start if Zoke or its data is already there.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { spawn, execFileSync } = require("node:child_process"), { createHash } = require("node:crypto"), { chromium } = require("playwright");
const { launch, wait, root } = require("./launch.cjs"), fake = require("./fake-provider.cjs"), { screen } = require("./capture.cjs"), { channel, latest } = require("../app/channel.cjs");
const local = process.env.LOCALAPPDATA, data = path.join(process.env.APPDATA, "Zoke"), dir = path.join(local, "Programs", "zoke"), exe = path.join(dir, "Zoke.exe"), kept = path.join(local, "Zoke Installers"), folder = channel("Zoke"), shots = path.join(root, ".captures", "channel"), note = path.join(shots, "before.json");
const ps = (s) => execFileSync("powershell", ["-NoProfile", "-Command", s], { encoding: "utf8" }).trim(), running = () => Number(ps("@(Get-Process Zoke -ErrorAction SilentlyContinue).Count"));
const listed = () => ps("(Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Where-Object { $_.DisplayName -like 'Zoke*' -and $_.DisplayName -notlike 'Zoke Test*' }).DisplayVersion");
const events = () => fs.readFileSync(path.join(data, "zoke.log"), "utf8").trim().split("\n").map((l) => JSON.parse(l)), run = (file, args) => new Promise((ok) => spawn(file, args, { stdio: "ignore" }).on("exit", ok));
const say = (t) => console.log("ok   " + t), kinds = (x) => ({ data: x.data, runs: x.runs, rooms: x.rooms, board: x.board, schedule: x.schedule, drafts: x.prefs.drafts, providers: x.providers });
const attach = async () => { const port = fs.readFileSync(path.join(data, "DevToolsActivePort"), "utf8").split("\n")[0], browser = await chromium.connectOverCDP("http://127.0.0.1:" + port); return browser.contexts()[0].pages()[0]; };

const phases = {
  async before() {
    assert.ok(!fs.existsSync(dir) && !listed(), "Zoke is already installed"); assert.ok(!fs.existsSync(data), "Zoke already has data on this PC, which this test won't touch");
    fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots, { recursive: true });
    const version = latest(folder); assert.equal(await run(path.join(folder, "Zoke-Setup.exe"), ["/S"]), 0); assert.equal(listed(), version);
    const provider = await fake(); fs.mkdirSync(data); fs.writeFileSync(note, JSON.stringify({ version, created: data }));
    let app = await launch(data, { exe, env: { ZOKE_PROVIDER_URL: provider.url } }); const status = (await app.call("status")).value; assert.equal(status.version, version); assert.equal(status.status, "current");
    await app.call("connect", { provider: "anthropic", key: "test-key" }); const snap = async () => (await app.call("snapshot")).value, agent = (await snap()).data.Agents[0].id;
    const project = (await app.call("saveItem", { kind: "Projects", item: { name: "Kept project", detail: "Must survive every update" } })).value.id;
    const id = (await app.call("send", { prompt: "Work to keep", project, recipient: agent, files: [] })).value; await wait(async () => (await snap()).runs.find((r) => r.id === id).stage === 2, 10000, "a draft"); await app.call("approve", { id });
    await app.page.getByLabel("Your prompt").fill("Unsent words"); await app.page.waitForTimeout(600); await app.close(); provider.close();
    // Reopened on its own, so it stays open while the next revision ships.
    spawn(exe, ["--remote-debugging-port=0"], { detached: true, stdio: "ignore" }).unref(); const from = events().length; await wait(() => events().slice(from).some((e) => e.event === "workspace-open"), 20000, "Zoke to open"); await new Promise((r) => setTimeout(r, 1000));
    const page = await attach(), saved = kinds((await page.evaluate(() => window.zoke.call("snapshot", {}))).value); assert.equal(saved.runs.length, 1);
    await page.screenshot({ path: path.join(shots, `1 before, ${version}.png`) }); await screen(page, "Settings"); await page.screenshot({ path: path.join(shots, `2 settings, ${version}.png`) }); await screen(page, "Home");
    fs.writeFileSync(note, JSON.stringify({ version, created: data, saved, events: events().length })); say(`${version} installed from the release folder, with a project, an approved run and unsent text. It's still open.`);
  },
  async after() {
    const was = JSON.parse(fs.readFileSync(note)), next = latest(folder); assert.equal(was.created, data); assert.notEqual(next, was.version, "Ship a revision first"); assert.ok(running() > 0, "Zoke should still be open");
    let page = await attach(); assert.equal(listed(), was.version); await page.evaluate(() => window.zoke.call("checkUpdate", {})); const waiting = (await page.evaluate(() => window.zoke.call("status", {}))).value;
    assert.equal(waiting.status, "ready"); assert.equal(waiting.next, next); assert.equal(waiting.version, was.version); say(`${was.version} stayed open while ${next} shipped, then got it ready in the background`);
    ps("Get-Process Zoke -ErrorAction SilentlyContinue | ForEach-Object { $_.CloseMainWindow() | Out-Null }"); await wait(() => running() === 0, 15000, "a normal close");
    // One ordinary start, as from the Start menu.
    const from = events().length, t = Date.now(); spawn(exe, [], { detached: true, stdio: "ignore" }).unref(); await wait(() => events().slice(from).some((e) => e.event === "workspace-open"), 90000, "the updated workspace"); const took = Date.now() - t;
    assert.deepEqual(events().slice(from).map((e) => `${e.version} ${e.event}`).slice(0, 4), [`${was.version} start`, `${was.version} installing`, `${next} start`, `${next} workspace-open`], "the old version must not open the workspace"); assert.equal(listed(), next);
    await wait(() => events().some((e) => e.version === next && e.event === "update-complete"), 15000, "the health check"); ps("Get-Process Zoke | ForEach-Object { $_.CloseMainWindow() | Out-Null }"); await wait(() => running() === 0, 15000, "a normal close");
    fs.writeFileSync(note, JSON.stringify({ ...was, next, from, took })); await phases.verify();
  },
  // The second half of "after": compares the updated copy with what was saved before.
  async verify() {
    const was = JSON.parse(fs.readFileSync(note)), { next, from, took } = was; assert.equal(listed(), next);
    const app = await launch(data, { exe }); const now = (await app.call("snapshot")).value; assert.deepEqual(kinds(now), was.saved, "saved data is identical"); assert.ok(Object.values(now.prefs.drafts).includes("Unsent words")); const s = (await app.call("status")).value; assert.equal(s.version, next); assert.equal(s.status, "current");
    say(`one restart took ${was.version} to ${next} in ${(took / 1000).toFixed(1)} s, before the workspace opened, with identical saved data`);
    await app.size(1440, 900); await app.page.screenshot({ path: path.join(shots, `3 after, ${next}.png`) }); await screen(app.page, "Settings"); await app.page.screenshot({ path: path.join(shots, `4 settings, ${next}.png`) }); await app.page.waitForTimeout(5000); await app.close();
    // Windows can hold the used installer during the first session after an update, so it goes on the next start.
    assert.ok(!fs.existsSync(path.join(data, "updates")), "the used installer copy is cleared");
    const asar = createHash("sha256").update(fs.readFileSync(path.join(dir, "resources", "app.asar"))).digest("hex").slice(0, 16);
    fs.writeFileSync(path.join(shots, "evidence.json"), JSON.stringify({ from: was.version, to: next, ms: took, asar, events: events().slice(from, from + 5) }, null, 2)); await phases.remove();
  },
  // Removes only what "before" added, and only if its note says it created the data folder.
  async remove() {
    const was = JSON.parse(fs.readFileSync(note)); assert.equal(was.created, data);
    if (fs.existsSync(exe)) { await run(path.join(dir, "Uninstall Zoke.exe"), ["/S", "/currentuser"]); await wait(() => !fs.existsSync(exe) && !listed(), 30000, "uninstall"); }
    await wait(() => !fs.existsSync(kept), 10000, "saved installers to go"); assert.ok(latest(folder), "uninstalling must not touch the release folder");
    fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(note); say("test copy and test data removed; the release folder is untouched");
  },
};
phases[process.argv[2]]?.().then(() => process.exit(0), (e) => { console.error("FAIL", e.stack.split("\n").slice(0, 12).join("\n")); try { console.error(events().slice(-10).map((x) => JSON.stringify(x)).join("\n")); } catch {} process.exit(1); });
