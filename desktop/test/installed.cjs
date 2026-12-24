// Installs the newest Zoke-Setup.exe from the release folder on this PC (or the one given), runs the end-to-end checks against the installed copy, then uninstalls it.
// Refuses to run if Zoke is already installed. Run it from a normal terminal.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { spawnSync, execFileSync } = require("node:child_process"), { launch, wait, root } = require("./launch.cjs");
const setup = process.argv[2] || path.join(require("../app/channel.cjs").channel("Zoke"), "Zoke-Setup.exe"), local = process.env.LOCALAPPDATA;
const ps = (s) => execFileSync("powershell", ["-NoProfile", "-Command", s], { encoding: "utf8" }).trim(), dir = path.join(local, "Programs", "zoke"), exe = path.join(dir, "Zoke.exe"), menu = path.join(process.env.APPDATA, "Microsoft/Windows/Start Menu/Programs/Zoke.lnk");
(async () => {
  assert.ok(!fs.existsSync(dir), "Zoke is already installed. Uninstall it first."); const hadData = fs.existsSync(path.join(process.env.APPDATA, "Zoke"));
  assert.equal(spawnSync(setup, ["/S"]).status, 0); assert.ok(fs.existsSync(exe)); assert.ok(fs.existsSync(menu), "Start menu shortcut");
  const secrets = fs.readFileSync(path.join(dir, "resources", "app.asar")); for (const s of ["BEGIN PRIVATE KEY", "Wild North", "fake-provider"]) assert.ok(!secrets.includes(s), s + " must not ship");
  console.log("ok    installed, Start menu shortcut added, no keys or sample data inside");
  const checks = spawnSync(process.execPath, [path.join(__dirname, "app.cjs")], { env: { ...process.env, ZOKE_EXE: exe }, encoding: "utf8" }); console.log(checks.stdout.trim());
  const data = path.join(root, ".captures", "installed"); fs.rmSync(data, { recursive: true, force: true }); fs.mkdirSync(data);
  const app = await launch(data, { exe }); await app.page.waitForTimeout(4000);
  const s = (await app.call("status")).value; assert.equal(s.local, true, "updates come from the release folder"); assert.equal(s.status, "current");
  await require("./capture.cjs").screen(app.page, "Settings"); const line = app.page.getByText("Updates come from the signed release folder on this PC."); await line.scrollIntoViewIfNeeded(); await app.page.screenshot({ path: path.join(root, ".captures", "installed-updates.png") }); console.log(`ok    ${s.version} says updates are on, and where they come from`);
  console.log(`info  opens in ${app.ms} ms, uses ${ps("[math]::Round((Get-Process Zoke | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB)")} MB of private memory when idle`);
  await app.close(); await wait(() => ps("@(Get-Process Zoke -ErrorAction SilentlyContinue).Count") === "0", 10000, "every process to exit");
  spawnSync(path.join(dir, "Uninstall Zoke.exe"), ["/S", "/currentuser"]); await wait(() => !fs.existsSync(exe) && !fs.existsSync(menu), 30000, "uninstall");
  assert.equal(fs.existsSync(path.join(process.env.APPDATA, "Zoke")), hadData); console.log("ok    closed cleanly and uninstalled"); process.exit(checks.status);
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
