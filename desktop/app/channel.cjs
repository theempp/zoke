// Updates from a signed release folder on this PC, for copies built by `npm run ship`. Hosted copies never load this.
// Each release is a folder named after its version that appears with one rename, so it is never half there.
// The folder isn't trusted: the updater checks the manifest's signature and this checks the installer against it.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), { createHash } = require("node:crypto"), { EventEmitter } = require("node:events"), { pipeline } = require("node:stream/promises");
const { newer } = require("./updater.cjs");
// Not in AppData: Windows can give packaged tools a private copy of new folders there, which Zoke wouldn't see.
const channel = (product) => path.join(os.homedir(), ".zoke", "releases", product);
const latest = (folder) => fs.readdirSync(folder).filter((n) => /^\d+\.\d+\.\d+$/.test(n)).reduce((a, b) => (!a || newer(b, a) ? b : a), "");

// Has the same methods as electron-updater's NsisUpdater, as far as Updater uses them.
class Channel extends EventEmitter {
  constructor({ folder, staging, parse, launch }) { super(); Object.assign(this, { folder, staging, parse, launch }); }
  file(name) { return path.join(this.folder, this.version, name); }
  async manifest() {
    this.version = latest(this.folder);
    if (!this.version) throw Error("No release");
    return Promise.all([fs.promises.readFile(this.file("latest.yml")), fs.promises.readFile(this.file("latest.yml.sig"))]);
  }
  async checkForUpdates() { return { updateInfo: (this.info = this.parse(await fs.promises.readFile(this.file("latest.yml"), "utf8"))) }; }
  async downloadUpdate() {
    const { url, sha512 } = this.info.files[0], name = path.basename(url), from = this.file(name), part = path.join(this.staging, name + ".part"), size = fs.statSync(from).size, hash = createHash("sha512");
    this.tidy(); fs.mkdirSync(this.staging, { recursive: true });
    let done = 0; const emit = (n) => this.emit("download-progress", { percent: (100 * (done += n)) / size });
    await pipeline(fs.createReadStream(from, { highWaterMark: 4e6 }), async function* (parts) { for await (const p of parts) { hash.update(p); emit(p.length); yield p; } }, fs.createWriteStream(part));
    if (hash.digest("base64") !== sha512) { this.tidy(); throw Object.assign(Error("The installer doesn't match the signed manifest."), { code: "HASH" }); }
    this.ready = path.join(this.staging, name); fs.renameSync(part, this.ready);
  }
  quitAndInstall() { this.launch(this.ready, ["--updated", "/S", "--force-run"]); }
  tidy() { fs.rmSync(this.staging, { recursive: true, force: true }); }
}
module.exports = { Channel, channel, latest };
