const assert = require("node:assert/strict");
const fixture = require("./fixture.cjs");

module.exports = async function benchmark(guard) {
  let calls = 0, privateAgent = false;
  const provider = {
    workspace: null, agentId: "agent_fixture", key: "fictional",
    request: async (url, options) => {
      calls++;
      assert.equal(options.headers["xi-api-key"], "fictional");
      assert.equal(options.body, undefined);
      if (url.endsWith("/agents/agent_fixture")) return Response.json({
        agent_id: "agent_fixture", platform_settings: { auth: { enable_auth: privateAgent } },
        conversation_config: { tts: { voice_id: "F9ouWFOKQi80JiC8qo7i" } }
      });
      assert.equal(url, "https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=agent_fixture");
      return Response.json({ signed_url: "wss://api.elevenlabs.io/v1/convai/conversation?conversation_signature=test" });
    }
  };
  const app = await fixture(undefined, undefined, provider);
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
      cookie, base,
      connect: (version, status, extra = {}) => request(base + "/commands",
        { version, command: { type: "zokiConnect", ...extra } }, status),
      quoteFile: base.split("/").pop() + "/suppliers",
      state: () => request(base + "/state"),
      access: group => request(base + "/access?group=" + group),
      send: async (command, code, version) =>
        request(base + "/commands", { command, version: version ?? (await request(base + "/state")).version }, code),
    };
  }

  try {
    let first = await login(app.url);
    const demo = first;
    for (let index = 0; index < 4; index++) {
      const sample = await login(app.url, index);
      provider.workspace = sample.base.split("/").pop();
      await sample.connect((await sample.state()).version, 403);
    }
    const owner = app.addOwner();
    first = await login(app.url, 4);
    provider.workspace = owner;
    const version0 = (await first.state()).version;
    await demo.connect((await demo.state()).version, 403);
    await first.connect(version0, 400, { text: "private" });
    await first.connect(version0 + 1, 409);
    assert.equal(calls, 0);
    await first.connect(version0, 502);
    assert.equal(calls, 1);
    privateAgent = true;
    const signed = await first.connect(version0, 200);
    assert.equal(signed.signed_url, "wss://api.elevenlabs.io/v1/convai/conversation?conversation_signature=test");
    assert.equal(calls, 3);
    assert.equal((await first.state()).version, version0);
    console.log("Zoki owner only signed connection passed");
    first = demo;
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
    const voiceProject = await project("Voice", "supplier", "Compare shirts");
    const say = (text, run = null, code = 200, group = voiceProject) =>
      first.send({ type: "zokiVoice", group, actorId, text, run }, code);
    const view = async () => (await first.state()).state.groups.find(g => g.id === voiceProject);
    const grant = allow => first.send({ type: "projectQuoteAccess", group: voiceProject, actorId, allow });
    const finish = (run, code) => first.send({ type: "zokiFinish", group: voiceProject, actorId, run }, code);
    const token = async () => {
      const { id, revision } = (await view()).voice;
      return { id, revision };
    };
    const denied = await read();
    await say("compare quotes", null, 403);
    await say("compare quotes", null, 403, personal);
    assert.deepEqual(await read(), denied);
    first = await login(await app.restart());
    assert.deepEqual(await read(), denied);
    await say("compare quotes", null, 403);
    await grant(true);
    await first.send({ type: "projectShipping", group: voiceProject, actorId, price: 25 });
    const base = await view();
    await say("compare quotes");
    const a = await token();
    const queued = await read();
    await first.send({ type: "zokiVoice", group: voiceProject, actorId: initial.agentIds[1],
      text: "stop", run: a }, 403);
    await first.send({ type: "zokiFinish", group: voiceProject, actorId, run: a, result: {} }, 400);
    assert.deepEqual(await read(), queued);
    await say("What are you checking?", a);
    assert.match((await view()).voice.reply, /50 shirts/);
    await say("Use 25 shirts instead.", a);
    const b = await token();
    assert.equal(b.id, a.id);
    assert.equal(b.revision, a.revision + 1);
    await finish(a, 409);
    await say("approve and send", b, 400);
    await say("Stop!", b);
    const stopped = await read();
    await finish(b, 409);
    url = await app.restart();
    first = await login(url);
    await finish(b, 409);
    assert.deepEqual(await read(), stopped);
    assert.equal((await view()).voice.status, "cancelled");
    assert.equal((await view()).voice.result, undefined);
    await say("compare quotes", b);
    const c = await token();
    await say("use 25 shirts", c);
    const d = await token();
    const other = await login(url);
    const currentVersion = (await read()).version;
    const complete = { type: "zokiFinish", group: voiceProject, actorId, run: d };
    const race = await Promise.all([first, other].map(session =>
      session.send(complete, null, currentVersion)));
    assert.deepEqual(race.sort(), [200, 409]);
    const done = await read();
    await finish(d, 409);
    await say("compare quotes", b, 409);
    assert.deepEqual(await read(), done);
    const { voice, ...rest } = await view();
    assert.equal(voice.result.quantity, 25);
    assert.equal(voice.result.supplier, "Ridge");
    assert.equal(voice.result.totalCents, 22450);
    assert.deepEqual(rest, base);
    await say("compare quotes", d);
    const e = await token();
    await say("show result", e);
    assert.equal((await view()).voice.result.totalCents, 42500);
    await say("stop", e, 409);
    await say("compare quotes", e);
    const oldSource = await token();
    await first.send({ type: "projectShipping", group: voiceProject, actorId, price: 40 });
    await finish(oldSource, 409);
    await say("compare quotes");
    const pending = await token();
    await grant(false);
    const revoked = await read();
    await finish(pending, 403);
    await say("status", pending, 403);
    assert.deepEqual(await read(), revoked);
    console.log("Zoki offline voice passed: progress, correction, stop, restart, denial, retry, revocation");
    console.log("V1 benchmark passed: identity, business, personal, memory, privacy, approvals, recovery");
  } finally {
    await app.close();
  }
};

