const assert = require("node:assert/strict");
const fixture = require("./fixture.cjs");
const { worker, Denied, command } = require("../policy.cjs");
(async () => {
  const f = await fixture();
  const origin = new URL(f.url).origin;
  try {
    for (const [name, password] of f.users) {
      const headers = { origin, "content-type": "application/json" };
      const login = await fetch(origin + "/api/login", {
        method: "POST",
        headers,
        body: JSON.stringify({ name, password }),
      });
      headers.cookie = login.headers.get("set-cookie").split(";")[0];
      const { base } = await (
        await fetch(origin + "/api/session", { headers })
      ).json();
      const read = async () =>
        (await fetch(origin + base + "/state", { headers })).json();
      let { state, version } = await read();
      const post = (command, v = version) =>
        fetch(origin + base + "/commands", {
          method: "POST",
          headers,
          body: JSON.stringify({ command, version: v }),
        });
      async function apply(command, status = 200) {
        if (command.type === "coordinate" && status === 200) {
          const review = await post({ ...command, type: "reviewLeadership" });
          command = { ...command, confirmation: (await review.json()).confirmation };
        }
        const response = await post(command);
        assert.equal(response.status, status, JSON.stringify(command));
        if (status === 200) ({ state, version } = await response.json());
        else {
          const after = await read();
          assert.equal(after.version, version);
          assert.deepEqual(after.state, state);
        }
      }
      const scope = (actor, group = 0) => ({
        workspace: base,
        version,
        group,
        actor,
      });
      const as = (identity) =>
        worker(identity, {
          workspace: base,
          version,
          state: structuredClone(state),
        });
      const denied = (fn) => assert.throws(fn, Denied);
      const mode = (lead, group = 0) => ({
        type: "coordinate",
        group,
        mode: lead === null ? "collaborative" : "leader",
        lead,
      });
      const run = (r, delegated = false) => ({
        type: "dryRun",
        id: r.id,
        payload: r.payload,
        group: 0,
        delegated,
      });
      const decide = (r, decision = "Approved") => ({
        type: "decide",
        group: 0,
        id: r.id,
        decision,
      });
      const profile = (source) => ({
        type: "profile",
        agent: 1,
        name: "Mira",
        role: "Researcher",
        task: "Quotes",
        source,
        color: 1,
      });
      const rehearse = { type: "rehearse", group: 0 };
      await apply({ type: "approveDraft", revision: 1 }, 409);
      await apply({ type: "quote", price: 25, revision: 1, note: null });
      await apply({ type: "approveDraft", revision: 1 });
      await apply({ type: "approveDraft", revision: 1 }, 409);
      await apply({ type: "connectApp" }, 403);
      await apply({ ...rehearse, actor: 1 }, 400);
      await apply(rehearse, 403);
      await apply(mode(99), 403);
      denied(() => as(scope(0)));
      denied(() => as(scope(1)).source("quotes"));
      await apply(profile(true));
      const granted = scope(1);
      assert.equal(as(granted).source("quotes").shipping, 25);
      denied(() => as(granted).source("email"));
      denied(() => as({ ...granted, workspace: "foreign" }));
      await apply({
        type: "group",
        ids: [1, 2],
        name: "Separate",
        job: "Different work",
        mode: "chief",
        lead: null,
        saved: false,
        project: true,
      });
      await apply({ type: "message", room: "g1", text: "other project only" });
      denied(() => as(scope(1, 1)).source("quotes"));
      denied(() => as(scope(3, 1)));
      assert.deepEqual(as(scope(1)).context().conversation, []);
      assert.equal(as(scope(0, 1)).context().preference, null);
      await apply({ type: "settings", memory: true, reminder: true });
      assert.equal(as(scope(0, 1)).context().preference, "Short summaries");
      assert.equal(as(scope(1, 1)).context().preference, null);
      await apply({ type: "settings", memory: false, reminder: true });
      assert.equal(as(scope(0, 1)).context().preference, null);
      await apply(profile(false));
      denied(() => as(granted));
      denied(() => as(scope(1)).source("quotes"));
      await apply({ type: "rehearse", group: 1 });
      await apply(mode(1));
      denied(() => as(scope(2)).rehearse());
      await apply(rehearse);
      const requests = state.groups[0].requests;
      assert.equal(state.groups[0].assignment.assignee, 2);
      await apply(rehearse, 403);
      await apply({ ...decide(requests[0]), actor: 2 }, 400);
      await apply({ ...decide(requests[0]), group: 1 }, 403);
      await apply({ ...run(requests[0]), id: "missing" }, 403);
      for (const r of requests) {
        await apply(run(r), 403);
        await apply(run(r, true), 403);
        await apply(decide(r));
        await apply(decide(r), 409);
        for (const [key, value] of Object.entries(r.payload)) {
          const payload = {
            ...r.payload,
            [key]: typeof value === "number" ? value + 1 : value + " changed",
          };
          await apply({ ...run(r), payload }, 403);
          await apply({ ...run(r, true), payload }, 403);
        }
      }
      const former = scope(1);
      await apply(mode(3));
      denied(() => as(former));
      denied(() => as(scope(1)).dryRun(requests[0].id, requests[0].payload));
      assert.equal(as(scope(3)).context().assignment.assignee, 2);
      await apply(mode(null));
      await apply(run(requests[0]), 403);
      await apply(run(requests[0], true), 403);
      await apply(mode(1));
      await apply(run(requests[0]), 403);
      await apply(rehearse);
      const [payment, publish, contact] = state.groups[0].requests;
      for (const r of [payment, publish, contact]) await apply(decide(r));
      // Handoff cleared delegation. Race only requests that could each succeed.
      await apply(run(payment, true), 403);
      const results = await Promise.all([
        post(run(payment)),
        post(run(payment)),
      ]);
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
      ({ version, state } = await read());
      assert.equal(state.groups[0].requests[0].receipt.dryRun, true);
      await apply(run(payment), 403);
      await apply(run(payment, true), 403);
      await apply(run(publish, true), 403);
      await apply(run(publish));
      await apply(run(publish), 403);
      await apply({ type: "revoke", group: 0, id: contact.id });
      await apply(run(contact), 403);
      await apply(run(contact, true), 403);
      await apply({
        type: "quote",
        revision: 1,
        price: 30,
        note: "New shipping",
      });
      assert.equal(state.approved, false);
      await apply({ type: "approveDraft", revision: 1 }, 409);
      const stale = state.groups[1].requests[0];
      await apply({ ...decide(stale), group: 1 }, 409);
      await apply({ type: "rehearse", group: 1 });
      const renewed = state.groups[1].requests;
      await apply({ ...decide(renewed[0], "Declined"), group: 1 });
      await apply({ ...run(renewed[0]), group: 1 }, 403);
      await apply({ ...decide(renewed[1]), group: 1 });
      await apply({ ...decide(renewed[2]), group: 1, actorId: state.agentIds[state.groups[1].delegate] });
      await apply({ ...run(renewed[2], true), group: 1 });
      const livePost = state.groups[1].requests[1];
      const expired = structuredClone(state);
      expired.groups[1].requests[1].expiresAt = 0;
      denied(() =>
        worker(scope(0, 1), {
          workspace: base,
          version,
          state: expired,
        }).dryRun(renewed[1].id, renewed[1].payload),
      );
      const replacement = command(
        { workspace: base, version, state: expired },
        { type: "renew", id: renewed[1].id, group: 1 },
      );
      assert.equal(replacement.groups[1].requests[1].status, "Pending");
      assert.notEqual(replacement.groups[1].requests[1].id, renewed[1].id);
      assert.equal(replacement.groups[1].requests[1].draftId, renewed[1].draftId);
      assert.equal(replacement.groups[1].requests[1].revision, renewed[1].revision);
      await apply({ type: "renew", group: 1, id: renewed[1].id }, 409);
      await apply({ type: "quote", revision: 2, price: 31, note: "Changed" });
      // Only the cloned policy fixture expired. The independent post on the
      // server still has its original approval and may be used exactly once.
      assert.deepEqual(state.groups[1].requests[1], livePost);
      await apply({ ...run(renewed[1]), group: 1 });
      await apply({ ...run(renewed[1]), group: 1 }, 403);
      await apply({ type: "reset" });
      await apply(run(payment), 403);
      console.log(
        name,
        "permissions, handoff, exact actions, delegate, race and revocation OK",
      );
    }
  } finally {
    await f.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
