const { app, BrowserWindow, dialog, ipcMain, Menu, net, Notification, powerMonitor, protocol, safeStorage, screen, session, shell } = require("electron");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { pathToFileURL } = require("node:url"), { spawn } = require("node:child_process");
const { Updater } = require("./updater.cjs");
// Loaded only after the updater has had a chance to undo a bad version.
let Store, Core, Fault, TYPES, ProviderError;

const PAGE = "zoke://app/", UI = path.join(__dirname, "ui"), dev = !app.isPackaged;
protocol.registerSchemesAsPrivileged([{ scheme: "zoke", privileges: { standard: true, secure: true } }]);
app.setAppUserModelId("app.zoke.desktop");
// Development builds keep their own data and never check the stable update feed.
if (dev && !app.commandLine.hasSwitch("user-data-dir")) app.setPath("userData", path.join(app.getPath("appData"), "Zoke Dev"));

const dir = app.getPath("userData");
let win, core, store, updater, quitting = false, skip, trial = false;
fs.mkdirSync(dir, { recursive: true });

// Codes and versions only. Never prompts, file names, answers or keys.
function log(event, detail = {}) {
  const file = path.join(dir, "zoke.log");
  try {
    if (fs.existsSync(file) && fs.statSync(file).size > 512 * 1024) fs.renameSync(file, file + ".old");
    fs.appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), version: app.getVersion(), event, ...detail }) + "\n");
  } catch {}
}
process.on("uncaughtException", (e) => { log("crash", { name: e.name, code: e.code }); if (dev) console.error(e); if (!core) fail(e); });
process.on("unhandledRejection", (e) => { log("rejection", { name: e?.name, code: e?.code }); if (dev) console.error(e); });

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.whenReady().then(start).catch((e) => fail(e));
}
function show() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
const send = (name, value) => { if (win && !win.isDestroyed()) win.webContents.send(name, value); };

/* ---------- window ---------- */
const boundsFile = path.join(dir, "window.json");
function savedBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(boundsFile, "utf8")), area = screen.getDisplayMatching(b).workArea;
    const seen = b.x < area.x + area.width - 80 && b.x + b.width > area.x + 80 && b.y >= area.y - 10 && b.y < area.y + area.height - 60;
    return { ...(seen && { x: b.x, y: b.y }), width: Math.min(b.width, area.width), height: Math.min(b.height, area.height), maximized: b.maximized };
  } catch { const a = screen.getPrimaryDisplay().workArea; return { width: Math.min(1440, a.width), height: Math.min(900, a.height) }; }
}
function createWindow() {
  const { maximized, ...bounds } = savedBounds();
  win = new BrowserWindow({ ...bounds, minWidth: 480, minHeight: 540, frame: false, show: false, backgroundColor: "#edf1f7", title: "Zoke", icon: path.join(__dirname, "icon.ico"),
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true, devTools: dev } });
  if (maximized) win.maximize();
  win.once("ready-to-show", () => win.show());
  let timer;
  const remember = () => { clearTimeout(timer); timer = setTimeout(() => { if (!win.isDestroyed() && !win.isMinimized()) fs.writeFileSync(boundsFile, JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() })); }, 300); };
  for (const e of ["resize", "move", "maximize", "unmaximize"]) win.on(e, remember);
  for (const e of ["maximize", "unmaximize"]) win.on(e, () => send("update", { maximized: win.isMaximized() }));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.on("will-frame-navigate", (e) => { if (!e.url.startsWith(PAGE)) e.preventDefault(); });
  win.webContents.on("render-process-gone", (_e, d) => { log("page-gone", { reason: d.reason }); if (!quitting && d.reason !== "clean-exit" && core) win.loadURL(PAGE + "index.html"); });
  win.webContents.on("context-menu", (_e, p) => {
    const items = [...(p.misspelledWord ? p.dictionarySuggestions.slice(0, 4).map((label) => ({ label, click: () => win.webContents.replaceMisspelling(label) })) : []), ...(p.isEditable ? [{ role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] : p.selectionText ? [{ role: "copy" }] : [])];
    if (items.length) Menu.buildFromTemplate(items).popup();
  });
  win.on("close", close);
}
async function close(e) {
  if (quitting) return;
  e.preventDefault();
  if (core?.busy()) {
    const { response } = await dialog.showMessageBox(win, { type: "question", message: "Work is still running", detail: "Closing Zoke pauses it. You can try again when you come back.", buttons: ["Keep working", "Pause and close"], defaultId: 0, cancelId: 0, noLink: true });
    if (response !== 1) return;
  }
  await finish();
  app.quit();
}
// Saves typed text and stops work, then closes the database.
async function finish() {
  if (quitting) return;
  if (core) await new Promise((ok) => { ipcMain.once("flushed", ok); setTimeout(ok, 1500); send("flush"); });
  quitting = true;
  try { if (core) updater.healthy(); core?.stop(); store?.close(); } catch (e) { log("close-failed", { code: e.code }); }
}
app.on("window-all-closed", () => app.quit());

/* ---------- local pages and files ---------- */
const CSP = {
  page: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'",
  // The workspace frame uses inline handlers, so it gets its own sandboxed origin with no network and no app bridge.
  frame: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src zoke: data:; font-src data:; base-uri 'none'; form-action 'none'; frame-ancestors zoke:",
};
async function serve(request) {
  const { pathname, host } = new URL(request.url), name = decodeURIComponent(pathname).slice(1) || "index.html", missing = new Response("", { status: 404 });
  if (host !== "app" || request.method !== "GET") return missing;
  const headers = { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
  if (name.startsWith("files/")) {
    const item = core?.item("Resources", name.slice(6));
    if (!item?.file?.mime.startsWith("image/")) return missing;
    try { return new Response(fs.readFileSync(path.join(core.files, item.file.stored)), { headers: { ...headers, "Content-Type": item.file.mime } }); } catch { return missing; }
  }
  const file = path.normalize(path.join(UI, name));
  if (!file.startsWith(UI + path.sep)) return missing;
  try {
    const res = await net.fetch(pathToFileURL(file).href), type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" }[path.extname(file)];
    return new Response(res.body, { headers: { ...headers, "Content-Type": type || res.headers.get("content-type") || "application/octet-stream", ...(file.endsWith(".html") && { "Content-Security-Policy": name === "workspace.html" ? CSP.frame : CSP.page }) } });
  } catch { return missing; }
}

/* ---------- requests from the window ---------- */
let cpu = os.cpus().map((c) => c.times);
const own = {
  status() { return { ...updater.state, maximized: win.isMaximized() }; },
  async pickFiles() {
    const r = await dialog.showOpenDialog(win, { title: "Add files", properties: ["openFile", "multiSelections"], filters: [{ name: "Images, text and PDF", extensions: Object.keys(TYPES).map((x) => x.slice(1)) }] });
    return r.canceled ? { added: [], problems: [] } : core.addFiles(r.filePaths);
  },
  system() {
    const next = os.cpus().map((c) => c.times), sum = (list, f) => list.reduce((a, t) => a + f(t), 0), all = (t) => t.user + t.nice + t.sys + t.idle + t.irq;
    const spent = sum(next, all) - sum(cpu, all), idle = sum(next, (t) => t.idle) - sum(cpu, (t) => t.idle), disk = fs.statfsSync(dir);
    cpu = next;
    return { cpu: spent ? Math.round(100 * (1 - idle / spent)) : 0, memory: Math.round(100 * (1 - os.freemem() / os.totalmem())), disk: Math.round(100 * (1 - disk.bavail / disk.blocks)) };
  },
  checkUpdate() { return updater.stage(); },
  async installUpdate() {
    if (core.busy()) throw new Fault("Work is still running. Pause it or let it finish, then restart.", "busy");
    if (updater.state.status !== "ready") throw new Fault("The update isn't ready yet.");
    const file = store.backup("before-update");
    await finish();
    updater.install(() => file);
  },
  async exportData() {
    const r = await dialog.showSaveDialog(win, { title: "Export your data", defaultPath: path.join(app.getPath("documents"), `Zoke export ${new Date().toISOString().slice(0, 10)}.json`), filters: [{ name: "JSON", extensions: ["json"] }] });
    if (r.canceled) return { saved: false };
    fs.writeFileSync(r.filePath, JSON.stringify(store.export(), null, 2));
    return { saved: true };
  },
  backup() { store.backup("manual"); return true; },
  backups() { return store.listBackups().map(({ name, at }) => ({ name, at })); },
  async restore({ name }) {
    const found = store.listBackups().find((b) => b.name === name);
    if (!found) throw new Fault("That backup no longer exists.");
    const copy = path.join(dir, "restore.sqlite");
    fs.copyFileSync(found.file, copy);
    store.backup("before-restore");
    await finish();
    replaceData(copy);
    app.relaunch(); app.exit(0);
  },
  openData() { return shell.openPath(dir).then(() => true); },
};
function replaceData(from) {
  if (!from || !fs.existsSync(from)) return;
  const file = path.join(dir, "zoke.sqlite");
  for (const end of ["-wal", "-shm"]) fs.rmSync(file + end, { force: true });
  fs.copyFileSync(from, file);
}
const trusted = (e) => e.senderFrame === win?.webContents.mainFrame && e.senderFrame.url.startsWith(PAGE);
const answer = async (work) => {
  try { return { ok: true, value: await work() }; }
  catch (e) {
    if (e instanceof Fault || e instanceof ProviderError) return { ok: false, error: { message: e.message, code: e.code } };
    log("request-failed", { name: e.name, code: e.code });
    if (dev) console.error(e);
    return { ok: false, error: { message: "Something went wrong. Nothing was changed.", code: "unknown" } };
  }
};
function listen() {
  ipcMain.handle("call", (e, method, args = {}) => answer(async () => {
    if (!trusted(e) || !core || quitting) throw new Fault("Zoke isn't ready.", "closed");
    const value = await (Object.hasOwn(own, method) ? own[method](args || {}) : core.call(method, args || {}));
    if (method === "prefs" && args.change?.scale) win.webContents.setZoomFactor(args.change.scale);
    return value;
  }));
  ipcMain.handle("drop", (e, paths) => answer(() => { if (!trusted(e) || !core) throw new Fault("Zoke isn't ready."); return core.addFiles(paths.filter((p) => typeof p === "string" && path.isAbsolute(p))); }));
  ipcMain.on("window", (e, action) => {
    if (!trusted(e)) return;
    if (action === "minimize") win.minimize();
    if (action === "maximize") win.isMaximized() ? win.unmaximize() : win.maximize();
    if (action === "close") win.close();
    if (action === "skip") skip?.();
  });
}
function notify({ title, body, run }) {
  if (!core?.prefs().notifications || !Notification.isSupported() || win?.isFocused()) return;
  const n = new Notification({ title, body, icon: path.join(__dirname, "icon.png") });
  n.on("click", () => { show(); if (run) send("open", run); });
  n.show();
}

/* ---------- start ---------- */
async function start() {
  log("start");
  session.defaultSession.setPermissionRequestHandler((_c, permission, done) => done(permission === "clipboard-sanitized-write"));
  Menu.setApplicationMenu(null);
  protocol.handle("zoke", serve);
  listen();

  const release = dev ? { feed: "", publicKey: "" } : require("./release.json");
  let engine = null;
  if (release.feed === "local") {
    const { Channel, channel } = require("./channel.cjs");
    engine = new Channel({ folder: channel(app.getName()), staging: path.join(dir, "updates"), parse: (t) => require("js-yaml").load(t), launch: (file, args) => {
      const setup = spawn(file, args, { detached: true, stdio: "ignore" });
      setup.once("spawn", () => { setup.unref(); app.quit(); });
      setup.once("error", (e) => { log("install-not-started", { code: e.code }); if (quitting) { app.relaunch(); app.exit(1); } });
    } });
  } else if (release.feed) { const { NsisUpdater } = require("electron-updater"); engine = new NsisUpdater({ provider: "generic", url: release.feed }); engine.logger = null; }
  updater = new Updater({ version: app.getVersion(), dir, installers: path.join(process.env.LOCALAPPDATA || dir, app.getName() + " Installers"), release, engine, log,
    fetch: (url, o) => net.fetch(url, o), parse: (t) => require("js-yaml").load(t), emit: (s) => send("update", s) });
  const last = updater.settle(replaceData);
  if (last === "rollback") return app.exit(0);
  trial = last === "trial";
  ({ Store } = require("./store.cjs")); ({ Core, Fault, TYPES } = require("./core.cjs")); ({ ProviderError } = require("./provider.cjs"));

  createWindow();
  await win.loadURL(PAGE + "boot.html");
  const skipped = new Promise((ok) => (skip = ok));
  const restarting = await updater.boot({ show: (s) => send("boot", s), skipped, backup: () => { const file = path.join(dir, "zoke.sqlite"); if (!fs.existsSync(file)) return null; const s = new Store(dir); try { return s.backup("before-update"); } finally { s.close(); } } });
  // The app normally closes within a second here. If the installer couldn't start, carry on with this version.
  if (restarting) { await new Promise((r) => setTimeout(r, 15000)); log("install-not-started"); }

  send("boot", { text: "Opening your workspace…" });
  store = new Store(dir);
  store.daily();
  core = new Core({ store, dir, notify, emit: (name, value) => (name === "fault" ? log("run-fault", value) : send(name, value)),
    vault: { available: () => safeStorage.isEncryptionAvailable(), encrypt: (t) => safeStorage.encryptString(t).toString("base64"), decrypt: (t) => safeStorage.decryptString(Buffer.from(t, "base64")) } });
  await win.loadURL(PAGE + "index.html");
  win.webContents.setZoomFactor(core.prefs().scale || 1);
  log("workspace-open");
  if (store.recovered) dialog.showMessageBox(win, { type: "warning", message: "Your data file was damaged", detail: (store.recovered.from ? "Zoke restored the latest good backup." : "No good backup was found, so Zoke started fresh.") + " The damaged file was kept in the data folder.", buttons: ["OK"] });
  setTimeout(() => { if (!quitting) updater.healthy(); }, 5000);
  setInterval(() => { if (!quitting) { core.tick(); if (new Date().getMinutes() === 0) store.daily(); } }, 15000);
  setInterval(() => { if (!quitting) updater.stage(); }, 3600e3);
  // Coming back online counts as a reason to check again.
  let online = net.isOnline();
  setInterval(() => { const on = net.isOnline(); if (on && !online && !quitting) updater.stage(); online = on; }, 10000);
  powerMonitor.on("resume", () => { if (!quitting) { core.tick(); core.changed(); updater.stage(); } });
  powerMonitor.on("shutdown", () => { finish(); });
}
function fail(error) {
  log("start-failed", { name: error.name, code: error.code });
  if (dev) console.error(error);
  // A fresh update that can't start tries again, then goes back to the previous version by itself.
  if (trial) { app.relaunch(); return app.exit(1); }
  const newer = error.code === "NEWER_DATA";
  dialog.showErrorBox("Zoke couldn't open", newer ? "Your data was saved by a newer version of Zoke. Install the latest version to open it. Nothing was changed." : `Your data is still in ${dir}, with backups in the backups folder. Try starting Zoke again.`);
  app.exit(1);
}
