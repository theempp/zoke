// Signed updates. The manifest needs an Ed25519 signature from the offline release key, and the download
// must match the SHA-512 inside that signed manifest. This is separate from Windows (Authenticode) signing.
const fs = require("node:fs"), path = require("node:path"), { spawn } = require("node:child_process");
const { createPublicKey, verify } = require("node:crypto");
const RETRY = 6 * 3600e3;

function verified(bytes, signature, publicKey) {
  try { return verify(null, bytes, createPublicKey(publicKey), Buffer.from(String(signature).trim(), "base64")); } catch { return false; }
}
const secure = (url) => /^https:\/\//.test(url) || /^http:\/\/127\.0\.0\.1:\d+(\/|$)/.test(url);
const newer = (a, b) => { const n = (v) => v.split("-")[0].split(".").map(Number); const [x, y] = [n(a), n(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return b.includes("-") && !a.includes("-"); };

class Updater {
  constructor({ version, dir, installers, release, engine, fetch, parse, log, emit, launch, now = Date.now }) {
    Object.assign(this, { version, dir, installers, release, engine, fetch, parse, log, now });
    this.launch = launch || ((file, args) => spawn(file, args, { detached: true, stdio: "ignore" }).unref());
    this.file = path.join(dir, "update.json");
    this.state = { version, status: release.feed && release.publicKey ? "idle" : "off", local: !!engine?.folder };
    this.set = (change) => { Object.assign(this.state, change); emit({ ...this.state }); };
    if (engine) {
      Object.assign(engine, { autoDownload: false, autoInstallOnAppQuit: false, allowDowngrade: false, allowPrerelease: false, disableWebInstaller: true });
      engine.on("download-progress", (p) => { this.set({ progress: Math.round(p.percent) }); this.onProgress?.(p.percent); });
      engine.on("error", () => {});
    }
  }
  read() { try { return JSON.parse(fs.readFileSync(this.file, "utf8")); } catch { return {}; } }
  write(v) { fs.writeFileSync(this.file + ".tmp", JSON.stringify(v)); fs.renameSync(this.file + ".tmp", this.file); }

  // Runs before any data is opened. Decides whether the last update worked, failed, or must be rolled back.
  settle(restoreData) {
    const saved = this.read(), job = saved.installing;
    if (saved.restore) { restoreData(saved.restore); delete saved.restore; this.write(saved); this.log("data-restored"); }
    if (!job) return "clean";
    if (this.version === job.to) {
      job.starts = (job.starts || 0) + 1;
      if (job.starts < 3) { this.write(saved); return "trial"; }
      const previous = path.join(this.installers, `Zoke-Setup-${job.from}.exe`);
      this.log("rollback", { from: job.to, to: job.from, installer: fs.existsSync(previous) });
      if (!fs.existsSync(previous)) return "stuck";
      this.write({ blocked: [...(saved.blocked || []), job.to], restore: job.backup, rolledBack: { from: job.to, to: job.from } });
      this.launch(previous, ["--updated", "/S", "--force-run"]);
      return "rollback";
    }
    const fails = (saved.failed?.version === job.to ? saved.failed.count : 0) + 1;
    this.write({ ...saved, installing: undefined, failed: { version: job.to, count: fails, at: this.now() } });
    this.log("install-failed", { version: job.to, count: fails });
    this.set({ message: `Version ${job.to} didn't install. Zoke kept ${this.version} and your data.` });
    return "failed";
  }
  // Called once the workspace has stayed open for a while, or was closed normally.
  healthy() {
    const saved = this.read();
    if (saved.rolledBack) this.set({ message: `Version ${saved.rolledBack.from} didn't start properly, so Zoke went back to ${this.version}. Your data is safe.` });
    if (saved.installing?.to === this.version) this.log("update-complete", { version: this.version });
    if (saved.installing || saved.rolledBack) this.write({ blocked: saved.blocked });
    // The local channel's installer copy has done its job. It may still be closing, so failing here is fine.
    if (this.state.status !== "ready" && !this.working) try { this.engine?.tidy?.(); } catch {}
    for (const f of fs.existsSync(this.installers) ? fs.readdirSync(this.installers).map((n) => path.join(this.installers, n)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).slice(2) : []) fs.rmSync(f, { force: true });
  }

  async get(name, timeout) {
    const res = await this.fetch(new URL(name, this.release.feed.replace(/\/?$/, "/")).href, { cache: "no-store", signal: AbortSignal.timeout(timeout) });
    if (!res.ok) throw Error("HTTP " + res.status);
    return Buffer.from(await res.arrayBuffer());
  }
  // Returns the signed manifest when there is something newer to install, otherwise null.
  async look(timeout = 15000) {
    if (this.state.status === "off") return null;
    if (!this.engine?.folder && !secure(this.release.feed)) { this.set({ status: "unsigned" }); return null; }
    this.set({ status: "checking", message: null });
    let bytes, signature;
    try { [bytes, signature] = await (this.engine?.folder ? this.engine.manifest() : Promise.all([this.get("latest.yml", timeout), this.get("latest.yml.sig", timeout)])); }
    catch { this.set({ status: "offline" }); return null; }
    if (!verified(bytes, signature, this.release.publicKey)) { this.log("bad-signature"); this.set({ status: "unsigned" }); return null; }
    const info = this.parse(bytes.toString("utf8")), saved = this.read();
    if (!newer(info.version, this.version) || saved.blocked?.includes(info.version)) { this.set({ status: "current", next: null, notes: null }); return null; }
    this.set({ next: info.version, notes: typeof info.releaseNotes === "string" ? info.releaseNotes : null });
    return info;
  }
  async download(info) {
    this.set({ status: "downloading", progress: 0 });
    try {
      const found = await this.engine.checkForUpdates();
      const got = found?.updateInfo;
      if (got?.version !== info.version || got.files?.[0]?.sha512 !== info.files?.[0]?.sha512 || got.files?.[0]?.url !== info.files?.[0]?.url) { this.log("manifest-mismatch"); this.set({ status: "unsigned" }); return false; }
      await this.engine.downloadUpdate();
      this.set({ status: "ready", progress: 100 });
      return true;
    } catch (error) { this.log("download-failed", { code: error.code }); this.set({ status: "failed" }); return false; }
  }
  // Background check while the app is in use. It only stages; it never restarts anything.
  async stage() {
    if (this.working || this.state.status === "ready") return;
    this.working = true;
    try { const info = await this.look(); if (info) await this.download(info); } finally { this.working = false; }
  }
  // At launch: fetch, verify and install before the workspace opens. Resolves true if the app is about to restart.
  async boot({ show, skipped, backup }) {
    if (this.state.status === "off") return false;
    show({ text: "Checking for updates…" });
    const info = await this.look(6000);
    if (!info) return false;
    const failed = this.read().failed;
    if (failed?.version === info.version && failed.count >= 2 && this.now() - failed.at < RETRY) { this.set({ status: "failed" }); return false; }
    show({ text: `Updating to ${info.version}…`, progress: 0, skip: true });
    this.onProgress = (p) => show({ text: `Updating to ${info.version}…`, progress: p, skip: true });
    this.working = true;
    const done = this.download(info).finally(() => { this.working = false; this.onProgress = null; });
    const ok = await Promise.race([done, skipped.then(() => "skip")]);
    if (ok !== true) return false;
    show({ text: `Installing ${info.version}. Zoke will reopen by itself.` });
    this.install(backup);
    return true;
  }
  install(backup) {
    const saved = this.read(), to = this.state.next;
    this.write({ ...saved, installing: { from: this.version, to, backup: backup(), at: this.now() } });
    this.log("installing", { from: this.version, to });
    this.engine.quitAndInstall(true, true);
  }
}
module.exports = { Updater, verified, newer, secure };
