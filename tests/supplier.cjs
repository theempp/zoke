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
      for (const g of state.groups)
        assert(!Object.hasOwn(g.supplierTask || {}, "checkpoint"));
    }
    if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return { data, status: res.status };
  }
  async function login(address, account = 0) {
    url = address;
    guard.allow(url);
    cookie = "";
    const [name, password] = app.users[account];
    await request("/api/login", { name, password });
    base = (await request("/api/session")).data.base;
    await request(base + "/state");
  }
  const send = async (command, status) => {
    if (command.type === "coordinate") {
      const review = await send({ ...command, type: "reviewLeadership" });
      command = { ...command, confirmation: review.data.confirmation };
    }
    return request(base + "/commands", { version, command }, status);
  };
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
    const queuedApproval = { id: pending.id, decision: "Approved" };
    await act("decide", queuedApproval, 403);
    await act("decide", { ...queuedApproval, actorId: state.agentIds[1] }, 403);
    const inbox = { type: "decide", group: 0, ...queuedApproval, actorId: state.agentIds[2] };
    const board = { type: "decide", group: team().id, id: pending.id, decision: "Declined" };
    const decisions = await Promise.all([send(inbox, null), send({ ...inbox, group: team().id }, null)]);
    assert.deepEqual(decisions.map(r => r.status).sort(), [200, 409]);
    await send(board, 409);
    const decided = team().requests[0];
    await login(await app.restart());
    await send(inbox, 409);
    await send(board, 409);
    assert.deepEqual(team().requests[0], decided);
    assert.equal(decided.approvedActorId, state.agentIds[2]);
    await send({ ...pending, delegated: true }, 403);
    const reviewed = team().requests[0];
    await act("editProposal", { id: reviewed.id, revision: reviewed.revision,
      payload: { ...reviewed.payload, content: "Confirm a different price" } }, 403);
    await act("editRecipient", { id: pending.id, recipient: "orders@northmill.example" });
    assert.equal(team().requests[0].draftId, reviewed.draftId);
    assert.equal(team().requests[0].revision, reviewed.revision + 1);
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

    // Identical names and overlapping rosters must never confer access.
    const file = base.split("/").pop() + "/suppliers";
    const project = (group, type, fields = {}, status) =>
      send({ type, group, ...fields }, status);
    const allow = (group, status, duration = "project") =>
      project(group, "grant", { file, duration }, status);
    const quotes = async group => (await request(base + "/access?group=" + group))
      .data.filter(a => a.quotes).map(a => a.name);
    for (const [ids, isProject] of [[[1,2],true], [[1,2],true], [[2,3],true], [[1,2],false]])
      await send({ type: "group", ids, project: isProject, name: "Launch",
        job: "Compare suppliers", mode: "leader", lead: 2, saved: true });
    await allow(3, 403);
    await allow(4, 403);
    await allow(1, 403, "remember");
    await project(1, "grant", { file: "foreign/suppliers", duration: "project" }, 403);
    await allow(1);
    await project(1, "nextTask", {}, 409);
    await project(1, "research");
    assert.deepEqual(await quotes(1), ["Mira"]);
    assert.deepEqual(await quotes(2), []);
    await project(2, "research", {}, 403);
    await project(2, "nextTask", {}, 403);
    const first = state.groups[1].supplierTask.id;
    await project(1, "rehearse");
    const old = state.groups[1].requests[0];
    await project(1, "decide", { id: old.id, decision: "Approved" });
    await project(1, "finish");
    assert.deepEqual(await quotes(1), []);
    await login(await app.restart());
    await project(1, "nextTask");
    const fresh = state.groups[1];
    assert.notEqual(fresh.supplierTask.id, first);
    assert.equal(fresh.history.at(-1).status, "Stale");
    for (const key of ["requests", "assignment", "delegate"]) assert(!(key in fresh));
    await project(1, "research");
    await project(1, "rehearse");
    for (const delegated of [true, false])
      await project(1, "dryRun", { id: old.id, payload: old.payload, delegated }, 403);
    const contact = state.groups[1].requests[0];
    await project(1, "decide", { id: contact.id, decision: "Approved" });
    const attempt = { id: contact.id, payload: contact.payload, delegated: false };
    await project(1, "dryRun", { ...attempt, delegated: true }, 403);
    const attempts = await Promise.all([1, 2].map(() => project(1, "dryRun", attempt, null)));
    assert.deepEqual(attempts.map(r => r.status).sort(), [200, 409]);
    await login(await app.restart());
    await project(1, "dryRun", attempt, 403);
    assert.equal(state.groups[1].requests.filter(r => r.receipt?.dryRun).length, 1);
    await allow(2);
    await project(2, "research");
    await project(1, "withdraw");
    await project(1, "nextTask", {}, 403);
    assert.deepEqual(await quotes(2), ["Mira"]);
    await project(2, "cancel");
    await project(2, "nextTask");
    await project(2, "finish");
    await project(2, "withdraw");
    await login(await app.restart());
    await project(2, "nextTask", {}, 403);
    await allow(1);
    await project(1, "finish");
    await allow(1, 200, "task");
    await project(1, "cancel");
    await project(1, "nextTask", {}, 403);
    await allow(1);
    await allow(2);
    await project(2, "finish");
    await profile(false);
    await profile(true);
    await project(1, "research", {}, 403);
    await project(1, "nextTask", {}, 403);
    await project(2, "nextTask", {}, 403);
    assert.equal(receipts().length, 1);
    await send({ type: "reset" });
    await profile(true);
    await allow(0);
    await act("research");
    await login(await app.restart());
    assert.equal(team().supplierTask.stage, "paused");
    await act("withdraw");
    await send({ type: "quote", revision: 1, price: 25, note: null });
    await act("research", {}, 403);
    await act("nextTask", {}, 403);
    console.log("Project boundaries, restart, new task, downgrade and revocation passed", guard.verify());

    console.log("QA start remembered");
    await require("./remembered.cjs")({
      send, project, allow, profile, quotes, file,
      state: () => state,
      reopen: async (account = 0) => login(await app.restart(), account),
    });
    console.log("Remembered consent, independent revocation and retries passed", guard.verify());
    console.log("QA passed remembered");

    console.log("QA start drafts");
    await require("./drafts.cjs")({
      send, state: () => state,
      reopen: async prepare => login(await app.restart(prepare)),
    });
    console.log("Independent draft edits, quote dependencies, renewal and retries passed", guard.verify());
    console.log("QA passed drafts");
  } finally {
    await app.close();
  }
}
run().then(async () => {
  await require("./v1.cjs")(guard);
  console.log("V1 network checks", guard.verify());
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
