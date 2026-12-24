// Starts the real app (development or installed) and drives it over Chromium's own debugging port.
const { spawn } = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const wait = async (test, ms = 20000, label = "condition") => { const end = Date.now() + ms; for (;;) { const v = await test(); if (v) return v; if (Date.now() > end) throw Error("Timed out waiting for " + label); await new Promise((r) => setTimeout(r, 60)); } };

async function launch(dir, { exe, env = {}, ready = true } = {}) {
  const port = path.join(dir, "DevToolsActivePort");
  fs.rmSync(port, { force: true });
  const log = path.join(dir, "zoke.log"), opened = () => (fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("workspace-open").length : 1), had = opened();
  const args = ["--remote-debugging-port=0", "--user-data-dir=" + dir], started = Date.now();
  const child = spawn(exe || require("electron"), exe ? args : [root, ...args], { cwd: root, env: { ...process.env, ...env }, stdio: ["ignore", "ignore", "pipe"] });
  process.on("exit", () => child.kill());
  let errors = "";
  child.stderr.on("data", (d) => (errors += d));
  const exited = new Promise((ok) => child.on("exit", ok));
  const app = { child, exited, errors: () => errors, problems: [] };
  const number = await wait(() => { try { const t = fs.readFileSync(port, "utf8"); return t.includes("\n") && t.split("\n")[0]; } catch { return null; } }, 20000, "the app to start");
  // Attaching while the start screen is still handing over can leave Playwright waiting forever.
  if (ready) { await wait(() => opened() > had, 20000, "the workspace to open"); app.ms = Date.now() - started; }
  app.browser = await chromium.connectOverCDP("http://127.0.0.1:" + number);
  app.page = await wait(() => app.browser.contexts()[0]?.pages()[0], 10000, "the window");
  app.page.setDefaultTimeout(8000);
  app.page.on("pageerror", (e) => app.problems.push(e.message));
  app.page.on("console", (m) => { if (m.type() === "error") app.problems.push(m.text()); });
  if (ready) { await app.page.getByLabel("Your prompt").waitFor({ timeout: 20000 }); }
  app.frame = app.page.frameLocator("iframe[title=Workspace]");
  app.size = async (width, height, deviceScaleFactor = 1) => { const s = (app.cdp ??= await app.browser.contexts()[0].newCDPSession(app.page)); await s.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false }); };
  app.call = (method, args) => app.page.evaluate(([m, a]) => window.zoke.call(m, a), [method, args || {}]);
  app.close = async () => { await app.page.getByRole("button", { name: "Close", exact: true }).click({ noWaitAfter: true }).catch(() => {}); const timer = setTimeout(() => child.kill(), 8000); await exited; clearTimeout(timer); };
  return app;
}
module.exports = { launch, wait, root };
