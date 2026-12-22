const guard = require("../comparison/guard.cjs");
guard.guard();
const assert = require("node:assert/strict");
const fixture = require("./fixture.cjs");

async function run() {
  const app = await fixture(); // Default backend, no comparison adapter.
  let url, cookie, base, version, state;
  async function request(path, body, expected = 200) {
    const res = await fetch(new URL(path, url), {
      method: body ? "POST" : "GET",
      headers: { origin: new URL(url).origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (expected) assert.equal(res.status, expected, JSON.stringify(body));
    if (res.ok && data.state) {
      ({ state, version } = data);
      assert(!Object.hasOwn(state.groups[0].supplierTask || {}, "checkpoint"));
    }
    if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return { data, status: res.status };
  }
  async function login(address) {
    url = address;
    guard.allow(url);
    cookie = "";
    const [name, password] = app.users[0];
    await request("/api/login", { name, password });
    base = (await request("/api/session")).data.base;
    await request(base + "/state");
  }
  const send = (command, status) => request(base + "/commands", { version, command }, status);
  const act = (type, fields = {}, status) => send({ type, group: 0, ...fields }, status);
  const profile = source => send({ type: "profile", agent: 1, name: "Mira",
    role: "Researcher", task: "Compare three suppliers", source, color: 1 });
  const team = () => state.groups[0];
  const grant = status => act("grant", { duration: "task", file: base.split("/").pop() + "/suppliers" }, status);
  const approve = () => act("decide", { id: team().requests[0].id, decision: "Approved" });
  const use = () => {
    const { id, payload } = team().requests[0];
    return { type: "dryRun", group: 0, id, payload, delegated: false };
  };
  try {
    await login(app.url);
    await grant(403);
    await profile(true);
    await act("grant", { duration: "task", file: "foreign/suppliers" }, 403);
    await grant();
    await act("research", { checkpoint: "shipping" }, 400);
    await act("research");
    assert.equal(team().supplierTask.stage, "paused");
    await act("withdraw");
    const access = await request(base + "/access?group=0");
    assert.equal(access.data.find(a => a.name === "Mira").quotes, false);
    await act("research", {}, 403);
    await grant();
    await act("research");
    await login(await app.restart());
    await act("research", {}, 409);
    await send({ type: "quote", revision: 1, price: 25, note: null });
    await act("research");
    assert.deepEqual(team().supplierTask.result,
      { supplier: "North Mill", quantity: 50, totalCents: 42500, revision: 1 });
    await act("coordinate", { mode: "leader", lead: 1 });
    await act("rehearse");
    const pending = use();
    await act("coordinate", { mode: "leader", lead: 2 });
    assert.deepEqual(use(), pending);
    await send(pending, 403);
    await approve();
    await send({ ...pending, delegated: true }, 403);
    await act("editRecipient", { id: pending.id, recipient: "orders@northmill.example" });
    await send(pending, 403);
    await approve();
    const exact = use();
    await send({ ...exact, payload: { ...exact.payload, content: "changed" } }, 403);
    const race = await Promise.all([send(exact, null), send(exact, null)]);
    assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
    await login(await app.restart());
    await send(exact, 403);
    const receipts = () => [...team().history, ...team().requests]
      .filter(r => r.payload.kind === "contact" && r.receipt?.dryRun);
    assert.equal(receipts().length, 1);
    assert.equal(receipts()[0].id, exact.id);
    console.log("50 shirts, North Mill $425, 200/409, one dry-run receipt after restart");
    await act("finish");
    await act("research", {}, 403);
    await grant();
    await act("research");
    await act("rehearse");
    await approve();
    const stale = use();
    await send({ type: "quote", revision: 1, price: 50, note: "Shipping changed" });
    await send(stale, 403);
    await send({ ...stale, delegated: true }, 403);
    await act("research");
    assert.equal(team().supplierTask.result.supplier, "Ridge");
    await act("rehearse");
    await approve();
    const revoked = use();
    await send({ ...revoked, delegated: true,
      payload: { ...revoked.payload, recipient: "orders@northmill.example" } }, 403);
    await act("revoke", { id: revoked.id });
    await send(revoked, 403);
    await act("cancel");
    await grant();
    await act("research");
    await act("rehearse");
    await approve();
    const withdrawn = use();
    await profile(false);
    await profile(true);
    await send(withdrawn, 403);
    await send({ ...withdrawn, delegated: true }, 403);
    await act("rehearse", {}, 403);
    assert.equal(receipts().length, 1);
    console.log("Revision, revocation and source withdrawal passed", guard.verify());
  } finally {
    await app.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
