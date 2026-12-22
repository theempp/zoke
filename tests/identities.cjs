const guard = require("../comparison/guard.cjs");
guard.guard();
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { command, worker, Denied } = require("../policy.cjs");
const { migrate, unpack } = require("../identities.cjs");
const sample = require("../preview/sample.js");
const fixture = require("./fixture.cjs");

function checkRollback() {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE workspaces(id TEXT, version INTEGER, state TEXT); PRAGMA user_version=1");
    const bad = sample();
    bad.groups[0].ids.push(99);
    const seed = db.prepare("INSERT INTO workspaces VALUES(?, 3, ?)");
    seed.run("valid", JSON.stringify(sample()));
    seed.run("invalid", JSON.stringify(bad));
    const rows = db.prepare("SELECT * FROM workspaces ORDER BY id");
    const before = rows.all();
    assert.throws(() => migrate(db), /identity reference/);
    assert.deepEqual(rows.all(), before);
    assert.equal(db.prepare("PRAGMA user_version").get().user_version, 1);
  } finally {
    db.close();
  }
}

// Build a v1 workspace using only the positional API. The fixture also
// includes a task from the release before explicit group and duration.
function legacy(workspace) {
  const state = sample();
  const current = { workspace, version: 7, state };
  const apply = (type, fields) => command(current, { type, ...fields });
  state.agents[1][3] = true;
  const file = workspace + "/suppliers";
  for (let i = 0; i < 3; i++)
    apply("group", { ids: [1, 2, 3], name: "Same", job: "Compare", project: true,
      mode: "leader", lead: 2, saved: true });
  apply("grant", { group: 0, duration: "task", file });
  delete state.groups[0].supplierTask.group;
  delete state.groups[0].supplierTask.duration;
  apply("grant", { group: 1, duration: "project", file });
  apply("research", { group: 1 });
  apply("rememberSupplierAccess", { actor: 1, file, consent: true });
  apply("withdraw", { group: 3 });
  apply("message", { room: "a2", text: "Private message" });
  apply("message", { room: "g1", text: "Team note" });
  apply("rehearse", { group: 2 });
  const [used, pending] = state.groups[2].requests;
  for (const r of [used, pending])
    apply("decide", { group: 2, id: r.id, decision: "Approved" });
  apply("dryRun", { group: 2, id: used.id, payload: used.payload, delegated: false });
  return state;
}

async function run() {
  checkRollback();
  const app = await fixture();
  let url, cookie, base, state, version;
  async function request(path, body, status = 200) {
    const res = await fetch(new URL(path, url), {
      method: body ? "POST" : "GET",
      headers: { origin: new URL(url).origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (status) assert.equal(res.status, status, JSON.stringify(body));
    if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    const data = await res.json();
    if (data.state) ({ state, version } = data);
    return { status: res.status, data };
  }
  async function login(account, address = url) {
    url = address;
    guard.allow(url);
    const [name, password] = app.users[account];
    cookie = "";
    await request("/api/login", { name, password });
    base = (await request("/api/session")).data.base;
    await request(base + "/state");
  }
  const send = (command, status, v = version) =>
    request(base + "/commands", { version: v, command }, status);
  const group = id => state.groups.find(g => g.id === id);
  const ids = () => [...state.agentIds, ...state.groups.map(g => g.id)];
  try {
    let before;
    await login(0, await app.restart(db => {
      const update = db.prepare("UPDATE workspaces SET state=?,version=? WHERE id=?");
      for (const row of db.prepare("SELECT id,name FROM workspaces").all()) {
        const main = row.name === app.users[0][0];
        if (main) before = legacy(row.id);
        update.run(JSON.stringify(main ? before : sample()), main ? 7 : 0, row.id);
      }
      db.exec("PRAGMA user_version=1");
    }));
    assert.equal(version, 8);
    const original = ids();
    assert.equal(new Set(original).size, 8);
    const [chief, mira, otis, lumi, kite, paused, decisions, excluded] = original;
    assert.equal(group(paused).supplierTask.stage, "paused");
    assert(!("checkpoint" in group(paused).supplierTask));
    assert.deepEqual(group(decisions).requests, JSON.parse(JSON.stringify(before.groups[2].requests)));
    const [used, approved] = group(decisions).requests;
    const dry = (r, target = decisions) => ({
      type: "dryRun", group: target, id: r.id, payload: r.payload, delegated: false,
    });
    await send(dry(approved), 409, 7);
    await send(dry(used), 403);
    await send(dry(approved, paused), 403);
    await send({ type: "nextTask", group: excluded }, 403);
    await login(1);
    assert.equal(version, 1);
    const [foreign, , , , foreignGroup] = ids();
    assert(!ids().some(id => original.includes(id)));
    await send({ type: "research", group: paused }, 403);
    await login(0);
    const profile = agent => ({ type: "profile", agent, name: "Same", role: "Maker",
      task: "Review", source: false, color: 1 });
    await send(profile(foreign), 403);
    await send(profile(paused), 403);
    await send({ type: "saveTeam", group: foreignGroup }, 403);
    await send({ type: "saveTeam", group: mira }, 403);
    await send({ type: "message", room: "a" + foreign, text: "Wrong account" }, 403);
    await send(profile(otis));
    await send(profile(lumi));
    await send({ type: "rename", name: "Same" });
    assert.deepEqual(ids(), original);
    await send(profile(4));
    const added = state.agentIds[4];
    const create = { type: "group", ids: [added, mira], lead: added, mode: "leader",
      name: "Same", job: "Compare", project: true, saved: false };
    await send({ ...create, id: paused }, 400);
    await send({ ...create, ids: [added, foreign] }, 403);
    await send({ ...create, ids: [added, 4] }, 400);
    await send(create);
    const extra = state.groups.at(-1).id;
    await send({ type: "message", room: "g" + extra, text: "New team" });
    await send({ type: "message", room: "a" + added, text: "New agent" });
    const after = version;
    // Physical order cannot define authority. Reorder without using a client
    // write path and check both the stored references and the HTTP projection.
    await login(0, await app.restart(db => {
      assert.equal(db.prepare("PRAGMA user_version").get().user_version, 2);
      const row = db.prepare("SELECT id,state FROM workspaces WHERE name=?").get(app.users[0][0]);
      const stored = JSON.parse(row.state);
      assert.equal(stored.groups[1].supplierTask.actor, mira);
      assert.equal(stored.groups[1].supplierGrant.group, paused);
      assert.equal(stored.groups[2].requests[0].receipt.actor, otis);
      assert.equal(stored.groups[2].assignment.assignee, mira);
      assert.deepEqual(stored.rememberedSupplier.excludedGroups, [excluded]);
      assert.equal(stored.rememberedSupplier.actor, mira);
      const invalid = structuredClone(stored);
      invalid.groups[0].ids[0] = foreign;
      assert.throws(() => unpack(invalid), /identity reference/);
      stored.agents.reverse();
      stored.groups.reverse();
      db.prepare("UPDATE workspaces SET state=?,version=version+1 WHERE id=?")
        .run(JSON.stringify(stored), row.id);
    }));
    assert.equal(version, after + 1);
    assert.deepEqual(ids().sort(), [...original, added, extra].sort());
    assert.equal(state.agentIds[0], chief);
    assert.equal(state.agentIds[1], mira);
    assert.equal(state.groups[0].id, kite);
    assert.equal(state.agentIds[group(decisions).lead], otis);
    assert.equal(state.agentIds[group(decisions).requests[0].receipt.actor], otis);
    assert.equal(state.agentIds[group(extra).lead], added);
    assert.deepEqual(state.messages["g" + state.groups.indexOf(group(paused))], before.messages.g1);
    assert.equal(state.messages["a" + state.agentIds.indexOf(otis)][0].text, "Private message");
    assert.equal(state.messages["a" + state.agentIds.indexOf(added)][0].text, "New agent");
    assert.equal(state.messages["g" + state.groups.indexOf(group(extra))][0].text, "New team");
    await send({ type: "nextTask", group: excluded }, 403);
    const scope = { group: paused, actor: mira, workspace: base.split("/").pop(), version };
    const current = { state, workspace: scope.workspace, version };
    assert.equal(worker(scope, current).source("quotes").shipping, null);
    assert.throws(() => worker({ ...scope, actor: foreign }, current), Denied);
    const access = await request(base + "/access?group=" + paused);
    assert.deepEqual(access.data.filter(a => a.quotes).map(a => a.agentId), [mira]);
    await send(dry(approved));
    await send(dry(approved), 403);
    await send({ type: "quote", price: 25, note: null, revision: 1 });
    await send({ type: "research", group: paused });
    assert.equal(group(paused).supplierTask.result.totalCents, 42500);
    await send({ type: "research", group: kite });
    await send({ type: "finish", group: paused });
    await send({ type: "nextTask", group: paused });
    await send({ type: "nextTask", group: extra });
    await send({ type: "revokeRememberedAccess", id: state.rememberedSupplier.id });
    await send({ type: "research", group: extra }, 403);
    await send({ type: "research", group: paused });
    assert.equal(group(decisions).requests[2].status, "Stale");
    await send(dry(approved), 403);
    await send({ type: "coordinate", group: decisions, mode: "leader", lead: lumi });
    await send({ type: "rehearse", group: decisions });
    // Only the outstanding contact needed a refresh. Keep both used receipts.
    const fresh = group(decisions).requests[2];
    assert.equal(fresh.payload.kind, "contact");
    assert.equal(group(decisions).delegate, undefined);
    assert.equal(fresh.leaderId, lumi);
    await send({ type: "decide", group: decisions, id: fresh.id, decision: "Approved" });
    const race = await Promise.all([send(dry(fresh), null), send(dry(fresh), null)]);
    assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
    const committed = version;
    await login(0, await app.restart());
    assert.equal(version, committed);
    await send(dry(fresh), 403);
    assert.equal(state.agentIds[group(decisions).requests[2].receipt.actor], lumi);
    const retained = group(decisions).requests[0].receipt;
    assert.equal(state.agentIds[retained.actor], otis);
    assert.deepEqual(retained, { ...used.receipt, actor: state.agentIds.indexOf(otis) });
    assert.equal(group(decisions).requests[0].id, used.id);
    assert.equal(group(decisions).requests[0].status, "Used");
    await send(dry(used), 403);
    await send({ type: "reset" });
    assert(!ids().some(id => original.includes(id)));
    await send(profile(added), 403);
    await send({ type: "research", group: kite }, 403);
    console.log("SQLite upgrade, rollback, reorder, isolation, stable IDs and retry passed", guard.verify());
  } finally {
    await app.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
