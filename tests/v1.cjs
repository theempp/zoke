const assert = require("node:assert/strict");
const fixture = require("./fixture.cjs");

module.exports = async function benchmark(guard) {
  const app = await fixture();
  async function login(url, index = 0) {
    guard.allow(url);
    const [name, password] = app.users[index];
    let cookie, base;
    async function request(path, body, status = 200) {
      const headers = { origin: new URL(url).origin, "content-type": "application/json" };
      if (cookie) headers.cookie = cookie;
      const res = await fetch(new URL(path, url), {
        method: body ? "POST" : "GET", headers, body: JSON.stringify(body),
      });
      if (status !== null) assert.equal(res.status, status, JSON.stringify(body));
      if (status === null) return res.status;
      if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
      return res.json();
    }
    await request("/api/login", { name, password });
    base = (await request("/api/session")).base;
    return {
      cookie,
      quoteFile: base.split("/").pop() + "/suppliers",
      state: () => request(base + "/state"),
      access: group => request(base + "/access?group=" + group),
      send: async (command, code, version) =>
        request(base + "/commands", { command, version: version ?? (await request(base + "/state")).version }, code),
    };
  }

  try {
    let first = await login(app.url);
    const legacy = await first.send({
      type: "group", ids: [1, 2], name: "Prior team", job: "Keep existing work",
      mode: "leader", lead: 1, saved: true, project: false,
    });
    const priorTeam = legacy.state.groups.at(-1).id;
    await first.send({ type: "rehearse", group: priorTeam });
    const initial = (await first.state()).state;
    assert.equal(initial.groups.at(-1).assignment.task, "First draft");
    await first.send({ type: "settings", memory: true, reminder: false });
    let result = await first.send({
      type: "profile", agent: initial.agents.length, name: "Nova", role: "Specialist",
      task: "Research and learning", color: 2, source: false,
    });
    const actorId = result.state.agentIds.at(-1);
    async function project(name, kind, task) {
      const created = await first.send({
        type: "group", ids: [actorId, initial.agentIds[1]], name, job: task,
        mode: "collaborative", lead: null, saved: true, project: true,
      });
      const id = created.state.groups.at(-1).id;
      await first.send({ type: "projectAssignment", group: id, actorId, kind, task });
      return id;
    }
    const business = await project("Shirts", "supplier", "Compare quotes");
    const personal = await project("Photography", "photography", "Practice photography");
    const read = async () => {
      const { state, version } = await first.state();
      return {
        version, state, business: state.groups.find(g => g.id === business),
        personal: state.groups.find(g => g.id === personal),
      };
    };
    const businessCommand = (type, fields, code) =>
      first.send({ type, group: business, actorId, ...fields }, code);
    const personalCommand = (type, fields, code) =>
      first.send({ type, group: personal, actorId, ...fields }, code);
    const quotes = async (group, expected) => {
      const access = await first.access(group);
      assert.equal(access.find(a => a.agentId === actorId).quotes, expected);
      assert.equal(access.find(a => a.agentId === initial.agentIds[1]).quotes, false);
    };
    const saved = await read();
    assert.deepEqual(saved.state.groups.slice(0, initial.groups.length), initial.groups);
    assert.deepEqual(saved.state.messages, initial.messages);
    assert.deepEqual(saved.state.agents.slice(0, -1), initial.agents);
    assert.equal(saved.business.projectInstruction, "Compare quotes");
    assert.equal(saved.personal.projectInstruction, "Practice photography");
    await personalCommand("projectAssignment", { kind: "photography", task: "Practice framing and light" });
    assert.deepEqual((await read()).business, saved.business);
    await quotes(business, false);
    await quotes(personal, false);
    const beforeDenial = await read();
    await businessCommand("projectShipping", { price: 25 }, 403);
    await personalCommand("projectQuoteAccess", { allow: true }, 403);
    await personalCommand("projectCompare", {}, 403);
    await first.send({ type: "grant", group: personal, duration: "project",
      file: first.quoteFile }, 403);
    await first.send({ type: "nextTask", group: personal }, 403);
    await first.send({ type: "rehearse", group: personal }, 403);
    assert.deepEqual(await read(), beforeDenial);
    await businessCommand("projectQuoteAccess", { allow: true });
    await quotes(business, true);
    await quotes(personal, false);
    await businessCommand("projectShipping", { price: 25 });
    let current = (await read()).business;
    const original = current.requests[0];
    assert.equal(current.supplierTask.result.totalCents, 42500);
    assert.match(original.payload.content, /\$425\.00.*50 shirts/);
    assert.deepEqual(current.supplierTask.result.totals, {
      "North Mill": 42500, Ridge: 43700, Field: 45000,
    });
    await first.send({ type: "decide", group: business, id: original.id, actorId, decision: "Approved" });
    await personalCommand("photographyPlan", { dates: ["2027-01-01", "2027-01-02", "2027-01-03"] });
    const practices = (await read()).personal.practice;
    await personalCommand("photographySession", { id: practices[1].id, date: "2027-01-04" });
    await personalCommand("photographySession", { id: practices[0].id });
    await businessCommand("projectShipping", { price: 40 });
    current = (await read()).business;
    const revised = current.requests[0];
    assert.equal(current.supplierTask.result.supplier, "Ridge");
    assert.equal(current.supplierTask.result.totalCents, 43700);
    assert.match(revised.payload.content, /\$437\.00.*50 shirts/);
    assert.equal(revised.draftId, original.draftId);
    assert.equal(revised.revision, original.revision + 1);
    assert.equal(current.history[0].status, "Stale");
    assert.equal(current.history[0].receipt, undefined);
    await first.send({ type: "dryRun", group: business, id: original.id,
      payload: original.payload, delegated: false }, 403);
    await first.send({ type: "decide", group: business, id: original.id, actorId, decision: "Approved" }, 403);

    let url = app.url;
    for (const winner of ["Approved", "Declined"]) {
      const second = await login(url);
      assert.notEqual(first.cookie, second.cookie);
      const { version, business: group } = await read();
      assert.equal((await second.state()).version, version);
      const { id, payload } = group.requests[0];
      const decide = decision => ({
        type: "decide", group: business, id, decision,
        ...(decision === "Approved" ? { actorId } : {}),
      });
      const loser = winner === "Approved" ? "Declined" : "Approved";
      const dryRun = { type: "dryRun", group: business, id, payload, delegated: false };
      // Both sessions review the same version. Control arrival order in each run.
      const winnerSession = winner === "Approved" ? first : second;
      const loserSession = winner === "Approved" ? second : first;
      await winnerSession.send(decide(winner), 200, version);
      await loserSession.send(decide(loser), 409, version);
      await loserSession.send(decide(loser), 409);
      const checkViews = async other => {
        const local = (await read()).business.requests[0];
        const remote = (await other.state()).state.groups.find(g => g.id === business).requests[0];
        assert.deepEqual(local, remote);
        assert.equal(local.id, id);
        assert.equal(local.status, winner);
        assert.equal(local.receipt, undefined);
      };
      await checkViews(second);
      url = await app.restart();
      first = await login(url);
      await checkViews(await login(url));
      if (winner === "Approved") {
        const retry = await login(url);
        const exact = (await read()).version;
        const executions = await Promise.all([
          first.send(dryRun, null, exact),
          retry.send(dryRun, null, exact),
        ]);
        assert.deepEqual(executions.sort(), [200, 409]);
        await retry.send(dryRun, 403);
        const receipt = (await read()).business.requests[0].receipt;
        assert.equal(receipt.dryRun, true);
        url = await app.restart();
        first = await login(url);
        assert.deepEqual((await read()).business.requests[0].receipt, receipt);
        await businessCommand("projectCompare");
      } else await first.send(dryRun, 403);
    }
    await businessCommand("projectCompare");
    const concurrent = await login(url);
    const { version, business: group } = await read();
    const id = group.requests[0].id;
    const decision = { type: "decide", group: business, id };
    const competing = await Promise.all([
      first.send({ ...decision, actorId, decision: "Approved" }, null, version),
      concurrent.send({ ...decision, decision: "Declined" }, null, version),
    ]);
    assert.deepEqual([...competing].sort(), [200, 409]);
    url = await app.restart();
    first = await login(url);
    const final = await read();
    assert.equal(final.business.requests[0].status, competing[0] === 200 ? "Approved" : "Declined");
    assert.equal(final.business.requests[0].receipt, undefined);
    const requests = [...final.business.requests, ...final.business.history];
    assert.equal(requests.filter(r => r.receipt).length, 1);
    assert.equal(final.state.memory, true);
    assert.equal(final.business.projectActorId, final.personal.projectActorId);
    assert.equal(final.personal.projectInstruction, "Practice framing and light");
    assert.deepEqual(final.personal.practice.map(p => [p.date, p.complete]), [
      ["2027-01-01", true], ["2027-01-04", false], ["2027-01-03", false],
    ]);
    await quotes(business, true);
    await quotes(personal, false);
    assert.deepEqual(final.state.groups.find(g => g.id === priorTeam), initial.groups.at(-1));

    await first.send({ type: "profile", agent: initial.agentIds[1], name: "Mira",
      role: "Researcher", task: "Compare suppliers", color: 1, source: true });
    const kiteAccess = await first.access(initial.groups[0].id);
    assert.equal(kiteAccess.find(a => a.agentId === initial.agentIds[1]).quotes, true);
    await first.send({ type: "rememberSupplierAccess", actor: initial.agentIds[1],
      file: first.quoteFile, consent: true });
    const beforePersonal = await read();
    await first.send({ type: "grant", group: personal, duration: "task", file: first.quoteFile }, 403);
    await first.send({ type: "nextTask", group: personal }, 403);
    assert.deepEqual(await read(), beforePersonal);
    await quotes(personal, false);
    console.log("V1 benchmark passed: identity, business, personal, memory, privacy, approvals, recovery");
  } finally {
    await app.close();
  }
};

