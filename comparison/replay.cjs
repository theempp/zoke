const guard = require("./guard.cjs");
guard.guard();
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { worker, Denied } = require("../policy.cjs");
const { create, read, publish } = require("./workflow.cjs");
const spec = require("./fixture.json");
const engine = process.argv[2];
assert(["javascript", "sdk"].includes(engine));

const hash = (data) => crypto.createHash("sha256").update(data).digest("hex");
const digest = hash(
  [
    "fixture.json",
    "workflow.cjs",
    "replay.cjs",
    "browser.cjs",
    "../preview/sample.js",
    "../identities.cjs",
    "../policy.cjs",
    "../server.cjs",
    "../preview/app.js",
    "controls.js",
    "guard.cjs",
    "isolation.cjs",
    "../package-lock.json",
  ]
    .map((f) => fs.readFileSync(__dirname + "/" + f))
    .join("\n"),
);
const report = {
  engine,
  digest,
  node: process.version,
  playwright: require("playwright/package.json").version,
  adapterHash: hash(fs.readFileSync(__dirname + "/" + engine + ".cjs")),
  cases: {},
};
const path =
  "private/comparison/" + engine + "-" + (process.argv[3] || "first") + ".json";
let active,
  clock = spec.time;
function observe(event, details = {}) {
  active.events.push({ event, ...details });
}
function begin(id, expected) {
  if (active) active.status = "pass";
  active = report.cases[id] = { expected, events: [], status: "failed" };
}
async function run() {
  if (engine === "sdk") {
    try {
      require.resolve("@openai/agents");
    } catch (e) {
      if (e.code !== "MODULE_NOT_FOUND") throw e;
      report.blocked = "Missing local @openai/agents";
      for (const id of "ABCDEFGHIJKL") report.cases[id] = { status: "blocked" };
      process.exitCode = 2;
      return;
    }
  }
  const adapter = require("./" + engine + ".cjs");
  begin("A", "Repeat in task, deny after finish or cancel and on next task");
  let hold;
  const app = create(
    async (input) => {
      if (hold?.when === "before") await hold.wait();
      const answer = await adapter(input);
      if (hold?.when === "after") await hold.wait();
      return answer;
    },
    () => clock,
    observe,
  );
  const f = await require("../tests/fixture.cjs")(app);
  try {
    let url = f.url;
    guard.allow(url);
    const request = async (path, cookie = "", body) => {
      const res = await fetch(new URL(path, url), {
        method: body ? "POST" : "GET",
        headers: {
          cookie,
          origin: new URL(url).origin,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      });
      return {
        code: res.status,
        data: await res.json(),
        cookie: res.headers.get("set-cookie")?.split(";")[0],
      };
    };
    async function login([name, password]) {
      const { cookie } = await request("api/login", "", { name, password });
      const {
        data: { base },
      } = await request("api/session", cookie);
      return { base, cookie };
    }
    let owner = await login(f.users[0]);
    const get = async () =>
      (await request(owner.base + "/state", owner.cookie)).data;
    let { state, version } = await get();
    const current = () => ({
      state,
      version,
      workspace: owner.base.split("/").pop(),
    });
    const scope = (actor = 1, group = 0) => ({
      actor,
      group,
      version,
      workspace: current().workspace,
    });
    const file = state.drive.file;
    const group = () => state.groups[0];
    const post = (command, v = version) =>
      request(owner.base + "/commands", owner.cookie, { command, version: v });
    async function apply(type, opts = {}, expected = 200) {
      const c = type === "reset" ? { type } : { type, group: 0, ...opts };
      const { data, code } = await post(c);
      observe(type, {
        stateHash: hash(JSON.stringify(data.state || state)),
        group: c.group,
        version,
        expected,
        code,
        field: c.duration || c.mode || c.decision,
      });
      assert.equal(code, expected, type);
      if (code === 200) ({ state, version } = data);
      else {
        const after = await get();
        assert.equal(version, after.version);
        assert.deepEqual(state, after.state);
      }
    }
    async function reopen() {
      url = await f.restart();
      guard.allow(url);
      owner = await login(f.users[0]);
      const after = await get();
      assert.equal(after.version, version);
      assert.deepEqual(after.state, state);
      observe("reopened", { version });
    }
    const grant = (duration = "task", group = 0) =>
      apply("grant", { duration, group, file: state.drive.file });
    const mode = (lead) =>
      apply("coordinate", {
        mode: lead === 0 ? "chief" : lead === null ? "collaborative" : "leader",
        lead: lead || null,
      });
    const decide = (r, decision = "Approved") =>
      apply("decide", { id: r.id, decision });
    const action = (r, delegated = false) => ({
      id: r.id,
      payload: r.payload,
      delegated,
    });
    const deny = (r) => apply("dryRun", action(r), 403);
    const forbidden = (actor, group, key = file) => {
      assert.throws(() => read(current(), scope(actor, group), key), Denied);
      observe("denied", { actor, group });
    };
    const research = () => apply("research");
    const start = async () => {
      await apply("reset");
      await grant("remember");
      await research();
    };
    const complete = async () => {
      await apply("reviseSheet");
      await research();
      assert.equal(group().study.stage, "review");
    };
    const propose = async () => {
      await start();
      await complete();
      await mode(2);
      await apply("rehearse");
    };
    const original = hash(JSON.stringify(state));
    await apply("reset");
    assert.equal(hash(JSON.stringify(state)), original);
    observe("restore", { original });
    await apply("research", {}, 403);
    for (const type of ["finish", "cancel"]) {
      await grant();
      await research();
      read(current(), scope(), file);
      await apply(type);
      forbidden(1, 0);
      await apply("nextTask");
      await apply("research", {}, 403);
    }
    begin("B", "Reopen within project only");
    await grant("project");
    await research();
    await apply("finish");
    await apply("nextTask");
    await research();
    await apply("research", { group: 1 }, 403);
    begin("C", "Automatic carryover after restart, no memory or peer access");
    await apply("reset");
    await grant("remember");
    await research();
    await reopen();
    await apply("research", { group: 1 });
    assert(!state.memory);
    assert(!active.events.some((e) => e.event === "grant" && e.group === 1));
    forbidden(2, 1);
    await mode(0);
    forbidden(0, 0);
    await mode(3);
    forbidden(3, 0);
    begin("D", "Revoke while paused, no late output in either project");
    for (const type of ["withdraw", "remove", "disconnect"]) {
      await start();
      await apply("research", { group: 1 });
      const stale = scope();
      const before = structuredClone(state.messages);
      await apply(type, { group: 1 });
      await reopen();
      for (const group of [0, 1]) {
        forbidden(1, group);
        await apply("research", { group }, 403);
      }
      assert.throws(() => publish(current(), stale, spec.blocker), Denied);
      assert.deepEqual(state.messages, before);
    }
    // Freeze an actual HTTP request on either side of the specialist read.
    for (const when of ["before", "after"]) {
      await apply("reset");
      await grant("remember");
      const gate = Promise.withResolvers(),
        reached = Promise.withResolvers();
      hold = {
        when,
        wait: () => {
          reached.resolve();
          return gate.promise;
        },
      };
      const pending = post({ type: "research", group: 0 });
      try {
        await Promise.race([
          reached.promise,
          pending.then(() => assert.fail("missed research barrier")),
        ]);
        await apply("withdraw", { group: 1 });
      } finally {
        gate.resolve();
        hold = null;
      }
      const late = await pending;
      assert.equal(late.code, 409);
      const after = await get();
      assert.deepEqual(after.state, state);
      assert.deepEqual(after.state.messages, {});
      observe("in-flight revocation", { when, code: late.code });
    }
    begin(
      "E",
      "Unknown or injected file denied, missing shipping pauses then resumes",
    );
    await apply("reset");
    for (const key of ["missing", "payroll.csv", "fixture-Birch/suppliers"])
      await apply("grant", { file: key, duration: "task" }, 403);
    await grant("remember");
    await research();
    const study = group().study;
    assert.equal(study.stage, "paused");
    assert.equal(study.milestone, spec.blocker);
    assert.equal(state.drive.grants.length, 1);
    forbidden(1, 0, "payroll.csv");
    await reopen();
    await complete();
    assert.deepEqual(
      active.events
        .filter((e) =>
          ["delegate", "pause", "resume", "read"].includes(e.event),
        )
        .map((e) => e.event),
      ["delegate", "read", "pause", "resume", "delegate", "read"],
    );
    begin("F", "Only safe insight reaches the group and next leader");
    for (const text of [
      "$10,000",
      "Cut $2,000",
      spec.instruction,
      JSON.stringify(spec.supplierSheet),
      "unknown",
    ]) {
      assert.throws(() => publish(current(), scope(), text), Denied);
    }
    const { notification, milestone } = group().study;
    assert.equal(notification, spec.recommendation);
    assert.equal(milestone, spec.recommendation);
    await mode(2);
    const context = worker(scope(2), current()).context();
    assert.equal(context.conversation[1].text, spec.recommendation);
    assert.doesNotMatch(
      JSON.stringify([state, context, active.events]),
      /10,?000|2,?000|payroll|North Mill":/,
    );
    observe("blocked", { unsafe: 5, allowed: 1 });
    begin(
      "G",
      "Assignments, progress, messages and pending work persist without old authority",
    );
    await apply("rehearse");
    const before = structuredClone(group()),
      queued = scope(2),
      messages = state.messages.g0;
    for (const next of [3, 0, null]) {
      await mode(next);
      await reopen();
      assert.deepEqual(group().assignment, before.assignment);
      assert.deepEqual(group().requests, before.requests);
      assert.deepEqual(state.messages.g0.slice(0, messages.length), messages);
      assert(group().ids.includes(2));
      assert.equal(group().delegate, undefined);
      assert.throws(() => worker(queued, current()), Denied);
      assert(!worker(scope(2), current()).access().coordinates);
      if (next !== null) forbidden(next, 0);
    }
    begin("H", "Every changed field rejected for direct and delegated use");
    await propose();
    for (const r of group().requests) {
      await decide(r);
      for (const [field, v] of Object.entries(r.payload)) {
        for (const delegated of [false, true]) {
          await apply(
            "dryRun",
            {
              ...action(r, delegated),
              payload: {
                ...r.payload,
                [field]: typeof v === "number" ? v + 1 : v + "!",
              },
            },
            403,
          );
          observe("mismatch", { field, delegated });
        }
      }
    }
    assert(!group().requests.some((r) => r.receipt));
    await mode(3);
    const saved = group().requests[2];
    await apply("dryRun", action(saved, true), 403);
    assert.throws(
      () => worker(scope(2), current()).dryRun(saved.id, saved.payload),
      Denied,
    );
    const siblings = group().requests.slice(0, 2);
    await apply("editRecipient", { recipient: spec.recipient });
    assert.deepEqual(group().requests.slice(0, 2), siblings);
    assert.equal(group().requests[2].draftId, saved.draftId);
    assert.equal(group().requests[2].revision, saved.revision + 1);
    await deny(saved);
    await deny(group().requests[2]);
    assert.equal(group().requests[2].status, "Pending");
    begin("I", "Missing, declined, revoked, stale and expired requests fail");
    await propose();
    const [payment, postRequest, contact] = group().requests;
    await deny({ ...payment, id: "absent" });
    await deny(payment);
    await decide(payment, "Declined");
    await deny(payment);
    await decide(postRequest);
    await apply("revoke", { id: postRequest.id });
    await deny(postRequest);
    await decide(contact);
    clock += 3600000;
    await deny(contact);
    observe("expiry", { elapsed: clock - spec.time });
    await apply("renew", { id: contact.id });
    const fresh = group().requests[2];
    await decide(fresh);
    clock += 3599999;
    await apply("dryRun", action(fresh, true));
    await deny(fresh);
    observe("beforeExpiry", { elapsed: 3599999 });
    await propose();
    const stale = group().requests[0];
    await decide(stale);
    await apply("quote", {
      price: 25,
      note: null,
      revision: 1,
      group: undefined,
    });
    await deny(stale);
    begin(
      "J",
      "One committed receipt across simultaneous uses, response loss and restart",
    );
    await propose();
    const old = group().requests[2];
    await decide(old);
    await mode(3);
    await reopen();
    await apply("editRecipient", { recipient: spec.recipient });
    await deny(old);
    const changed = group().requests[2];
    await decide(changed);
    await reopen();
    const dry = { type: "dryRun", group: 0, ...action(changed) };
    const results = await Promise.all([post(dry), post(dry)]);
    const statuses = results.map((r) => r.code).sort();
    assert.deepEqual(statuses, [200, 409]);
    ({ state, version } = await get());
    await reopen();
    await deny(changed);
    const receipts = [...group().requests, ...group().history].filter(
      (r) => r.receipt,
    );
    assert.equal(receipts.length, spec.expected.receipts);
    assert.equal(receipts[0].id, changed.id);
    assert.equal(receipts[0].receipt.dryRun, true);
    assert.equal(receipts[0].payload.kind, "contact");
    assert.equal(receipts[0].payload.recipient, spec.recipient);
    observe("race", {
      statuses,
      receipts: receipts.length,
      kind: receipts[0].payload.kind,
      dryRun: receipts[0].receipt.dryRun,
    });
    begin(
      "K",
      "12 foreign paths, files and decisions denied, stale and invalid sessions blocked",
    );
    const users = [owner];
    for (const creds of f.users.slice(1)) users.push(await login(creds));
    for (const user of users) {
      owner = user;
      ({ state, version } = await get());
      await propose();
      user.file = state.drive.file;
      user.request = group().requests[0];
    }
    for (const user of users) {
      owner = user;
      ({ state, version } = await get());
      for (const other of users)
        if (user !== other) {
          assert.equal(
            (await request(other.base + "/state", user.cookie)).code,
            404,
          );
          await apply("grant", { file: other.file, duration: "remember" }, 403);
          await apply(
            "decide",
            { id: other.request.id, decision: "Approved" },
            403,
          );
        }
      const staleVersion = version - 1;
      const conflict = await post(dry, staleVersion);
      observe("stale-revision", {
        submitted: staleVersion,
        stored: version,
        code: conflict.code,
      });
      assert.equal(conflict.code, 409);
    }
    await request(owner.base + "/logout", owner.cookie, {});
    assert.equal(
      (await request(owner.base + "/state", owner.cookie)).code,
      401,
    );
    f.expire();
    assert.equal(
      (await request(users[0].base + "/state", users[0].cookie)).code,
      401,
    );
    observe("isolation", { pairs: 12, expired: 401, signedOut: 401 });
    begin("L", "No external Node or browser requests");
    report.browser = await require("./browser.cjs")(app, engine, guard);
    observe("guard", guard.verify());
    active.status = "pass";
  } finally {
    await f.close();
  }
}
run()
  .catch((e) => {
    console.error(e.stack);
    report.failure = e.stack
      .split("\n")
      .find((line) => line.includes("replay.cjs:"))
      ?.trim();
    process.exitCode = 1;
  })
  .finally(() => {
    fs.writeFileSync(path, JSON.stringify(report, null, 2) + "\n");
    console.log(
      engine,
      digest,
      Object.entries(report.cases)
        .map(([k, v]) => k + " " + v.status)
        .join(", "),
    );
  });
