const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { createHash } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { Store, migrations } = require("../../app/store.cjs");
const { Zoki } = require("../../app/zoki.cjs");
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "zoke-test-"));
const sha = (t) => createHash("sha256").update(t).digest("hex");
const denied = (status) => (e) => e.status === status;

function setup() {
  const store = new Store(temp()), zoki = new Zoki(store);
  const ids = ["a", "b", "c"].map((x) => x.repeat(8) + "-0000-4000-8000-000000000000");
  const agents = ["Pip", "Luna", "Kit"].map((name, i) => ({ id: ids[i], name, detail: "Role " + i, portrait: i }));
  const project = { id: "dddddddd-0000-4000-8000-000000000000", name: "First", detail: "Start here" };
  zoki.seed(agents, project, ids[1]);
  return { store, zoki, ids, project: project.id };
}

test("records survive reopening and export leaves secrets out", () => {
  const dir = temp(), store = new Store(dir);
  store.put("item", "1", { id: "1", name: "Kept" });
  store.put("secret", "anthropic", { value: "hidden-value" });
  store.event("receipt", "1", { ok: true });
  store.close();
  const again = new Store(dir);
  assert.equal(again.get("item", "1").name, "Kept");
  assert.equal(again.events("receipt")[0].ok, true);
  assert.ok(!JSON.stringify(again.export()).includes("hidden-value"));
  again.close();
});

test("a failed migration leaves the old data and version untouched", () => {
  const dir = temp(), store = new Store(dir);
  store.put("item", "1", { id: "1" });
  store.close();
  assert.throws(() => new Store(dir, { ...migrations, 4: "CREATE TABLE extra (x); INSERT INTO missing VALUES (1)" }, 4));
  const db = new DatabaseSync(path.join(dir, "zoke.sqlite"));
  assert.equal(db.prepare("PRAGMA user_version").get().user_version, 3);
  assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='extra'").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM records").get().n, 1);
  db.close();
  assert.equal(fs.readdirSync(path.join(dir, "backups")).filter((f) => f.includes("before-migration")).length, 1);
});

test("data from a newer version is refused, not downgraded", () => {
  const dir = temp(); new Store(dir).close();
  const db = new DatabaseSync(path.join(dir, "zoke.sqlite")); db.exec("PRAGMA user_version=9"); db.close();
  assert.throws(() => new Store(dir), (e) => e.code === "NEWER_DATA");
});

test("a damaged file is kept and the newest good backup restored", () => {
  const dir = temp(), store = new Store(dir);
  store.put("item", "1", { id: "1" }); store.backup("manual"); store.close();
  fs.writeFileSync(path.join(dir, "zoke.sqlite"), "not a database ".repeat(500));
  const again = new Store(dir);
  assert.ok(again.recovered.from);
  assert.ok(fs.existsSync(again.recovered.kept));
  assert.equal(again.get("item", "1").id, "1");
  again.close();
});

test("only a project's own members may work in it", () => {
  const { zoki, ids, project, store } = setup();
  zoki.authorize(project, ids[1]);
  zoki.project({ id: project, name: "First", detail: "Start here" }, [ids[1]], ids[1]);
  assert.throws(() => zoki.authorize(project, ids[2]), denied(403));
  const other = zoki.project({ name: "Second", detail: "Other" }, [ids[2]], ids[2]);
  zoki.authorize(other, ids[2]);
  assert.throws(() => zoki.authorize(other, ids[1]), denied(403));
  store.close();
});

test("agents can be added, edited and made a project leader", () => {
  const { zoki, ids, project, store } = setup();
  const id = zoki.agent({ name: "Moss", detail: "Researcher", portrait: 3 });
  assert.equal(zoki.agent({ id, name: "Moss Two", detail: "Researcher", portrait: 3 }), id);
  zoki.project({ id: project, name: "First", detail: "Start here" }, [ids[1], id], id);
  assert.equal(zoki.current().state.agents.at(-1)[0], "Moss Two");
  zoki.authorize(project, id);
  assert.throws(() => zoki.authorize(project, ids[2]), denied(403));
  store.close();
});

test("approval is bound to the exact text reviewed", () => {
  const { zoki, ids, project, store } = setup();
  const id = zoki.submit(project, ids[1], { runId: "run-1", sha256: sha("draft"), title: "Draft" });
  assert.throws(() => zoki.approve(project, id, sha("edited")), denied(409));
  assert.equal(zoki.request(project, id).status, "Pending");
  zoki.approve(project, id, sha("draft"));
  assert.equal(zoki.request(project, id).status, "Approved");
  zoki.revoke(project, id);
  assert.notEqual(zoki.request(project, id).status, "Approved");
  assert.throws(() => zoki.approve(project, id, sha("draft")));
  store.close();
});

test("a new draft makes the older request stale; outsiders can't submit", () => {
  const { zoki, ids, project, store } = setup();
  const first = zoki.submit(project, ids[1], { runId: "run-1", sha256: sha("one"), title: "One" });
  const second = zoki.submit(project, ids[1], { runId: "run-1", sha256: sha("two"), title: "Two" });
  assert.throws(() => zoki.approve(project, first, sha("one")));
  zoki.approve(project, second, sha("two"));
  zoki.project({ id: project, name: "First", detail: "Start here" }, [ids[1]], ids[1]);
  assert.throws(() => zoki.submit(project, ids[2], { runId: "run-2", sha256: sha("x"), title: "X" }), denied(403));
  store.close();
});

test("a denied command changes nothing", () => {
  const { zoki, project, store } = setup(), before = zoki.row();
  assert.throws(() => zoki.run({ type: "decide", group: project, id: "nope", decision: "Approved" }));
  assert.deepEqual(zoki.row(), before);
  store.close();
});
