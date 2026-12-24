// One SQLite file in the user's data folder. Never written inside the install folder.
const fs = require("node:fs"), path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const SCHEMA = 3;
const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");

// Each step moves user_version up by one, inside one transaction. Never edit a shipped step.
const migrations = {
  3: `CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT, verifier BLOB,
        version INTEGER DEFAULT 0, state TEXT NOT NULL);
      CREATE TABLE records (kind TEXT, id TEXT, data TEXT NOT NULL, updated INTEGER, PRIMARY KEY (kind, id));
      CREATE TABLE events (n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL, ref TEXT, data TEXT NOT NULL);
      CREATE INDEX events_ref ON events(kind, ref);`,
};

function healthy(file) {
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    return db.prepare("PRAGMA quick_check").get().quick_check === "ok";
  } catch { return false; } finally { db?.close(); }
}

class Store {
  constructor(dir, steps = migrations, target = SCHEMA) {
    this.dir = dir;
    this.file = path.join(dir, "zoke.sqlite");
    this.backups = path.join(dir, "backups");
    this.depth = 0;
    fs.mkdirSync(this.backups, { recursive: true });
    const existed = fs.existsSync(this.file) && fs.statSync(this.file).size > 0;
    if (existed && !healthy(this.file)) this.recovered = this.recover();
    this.db = new DatabaseSync(this.file);
    this.db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000");
    try {
      const from = this.version();
      if (from > target) throw Object.assign(Error("This data was saved by a newer version of Zoke."), { code: "NEWER_DATA" });
      if (from && from < target) this.backup("before-migration");
      for (let v = Math.max(from + 1, 3); v <= target; v++) this.tx(() => this.db.exec(steps[v] + `;PRAGMA user_version=${v}`));
    } catch (error) { this.db.close(); throw error; }
  }
  version() { return this.db.prepare("PRAGMA user_version").get().user_version; }

  // The damaged file is kept beside the backups, never deleted.
  recover() {
    const kept = path.join(this.dir, `damaged-${stamp()}.sqlite`);
    fs.renameSync(this.file, kept);
    for (const end of ["-wal", "-shm"]) if (fs.existsSync(this.file + end)) fs.renameSync(this.file + end, kept + end);
    const good = this.listBackups().find((b) => healthy(b.file));
    if (good) fs.copyFileSync(good.file, this.file);
    return { kept, from: good?.name || null };
  }
  listBackups() {
    return fs.readdirSync(this.backups).filter((f) => f.endsWith(".sqlite"))
      .map((name) => ({ name, file: path.join(this.backups, name), at: fs.statSync(path.join(this.backups, name)).mtimeMs }))
      .sort((a, b) => b.at - a.at);
  }
  backup(reason = "manual") {
    const file = path.join(this.backups, `${stamp()} ${reason}.sqlite`);
    this.db.prepare("VACUUM INTO ?").run(file);
    for (const old of this.listBackups().slice(10)) fs.rmSync(old.file);
    return file;
  }
  daily() {
    const last = this.listBackups()[0];
    if (!last || Date.now() - last.at > 864e5) this.backup("daily");
  }

  tx(work) {
    if (this.depth) return work();
    this.db.exec("BEGIN IMMEDIATE");
    this.depth++;
    try { const result = work(); this.db.exec("COMMIT"); return result; }
    catch (error) { this.db.exec("ROLLBACK"); throw error; }
    finally { this.depth--; }
  }
  all(kind) { return this.db.prepare("SELECT data FROM records WHERE kind=? ORDER BY rowid").all(kind).map((r) => JSON.parse(r.data)); }
  get(kind, id) { const r = this.db.prepare("SELECT data FROM records WHERE kind=? AND id=?").get(kind, id); return r && JSON.parse(r.data); }
  put(kind, id, data) {
    this.db.prepare("INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data, updated=excluded.updated")
      .run(kind, id, JSON.stringify(data), Date.now());
    return data;
  }
  remove(kind, id) { this.db.prepare("DELETE FROM records WHERE kind=? AND id=?").run(kind, id); }
  // Append only: receipts, decisions, schedule outcomes.
  event(kind, ref, data = {}) { this.db.prepare("INSERT INTO events(at,kind,ref,data) VALUES(?,?,?,?)").run(Date.now(), kind, ref, JSON.stringify(data)); }
  events(kind, limit = 100) {
    return this.db.prepare("SELECT n,at,ref,data FROM events WHERE kind=? ORDER BY n DESC LIMIT ?").all(kind, limit).map((e) => ({ ...JSON.parse(e.data), n: e.n, at: e.at, ref: e.ref }));
  }
  // Provider keys are left out on purpose.
  export() {
    const records = {};
    for (const r of this.db.prepare("SELECT kind,id,data FROM records WHERE kind<>'secret' ORDER BY rowid").all()) (records[r.kind] ??= []).push(JSON.parse(r.data));
    return { app: "Zoke", schema: this.version(), exported: new Date().toISOString(), records,
      events: this.db.prepare("SELECT n,at,kind,ref,data FROM events ORDER BY n").all().map((e) => ({ ...e, data: JSON.parse(e.data) })) };
  }
  close() { if (this.db.isOpen) { this.db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); this.db.close(); } }
}
module.exports = { Store, SCHEMA, healthy, migrations };
