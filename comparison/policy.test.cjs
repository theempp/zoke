const assert = require("node:assert/strict");
const { test } = require("node:test");
const { seed, read, publish, create } = require("./workflow.cjs");
const { Denied, worker } = require("../policy.cjs");
const fixture = require("./fixture.json");
const { execute } = create(require("./javascript.cjs"));
const workspace = "fixture-Aster";
function setup() {
  const current = { workspace, state: seed(workspace), version: 0 };
  const scope = (actor = 1, group = 0) => ({
    workspace,
    actor,
    group,
    version: current.version,
  });
  const apply = async (type, options = {}) => {
    await execute(current, { type, group: 0, ...options });
    current.version++;
  };
  const file = current.state.drive.file;
  return {
    current,
    scope,
    apply,
    file,
    grant: (duration) => apply("grant", { file, duration }),
  };
}
test("fresh starts, no legacy elevation, assignment and file boundaries", async () => {
  const { current, scope, grant, file } = setup();
  assert.deepEqual(current.state, seed(workspace));
  current.state.agents[1][3] = true;
  assert.throws(() => read(current, scope(), file), Denied);
  await grant("remember");
  assert.equal(read(current, scope(), file).instruction, fixture.instruction);
  for (const key of ["payroll.csv", undefined, "fixture-Birch/suppliers"])
    assert.throws(() => read(current, scope(), key), Denied);
  current.state.groups[0].study.agent = 2;
  assert.throws(() => read(current, scope(), file), Denied);
  assert.throws(() => read(current, scope(2), file), Denied);
  current.state.groups[0].study.agent = 1;
  current.state.groups[0].ids = [2, 3];
  assert.throws(() => read(current, scope(), file), Denied);
});
for (const duration of ["task", "project", "remember"])
  test(duration + " duration", async () => {
    const { current, scope, apply, file, grant } = setup();
    await grant(duration);
    read(current, scope(), file);
    read(current, scope(), file);
    if (duration !== "remember")
      assert.throws(() => read(current, scope(1, 1), file), Denied);
    else read(current, scope(1, 1), file);
    await apply("finish");
    assert.throws(() => read(current, scope(), file), Denied);
    await apply("nextTask");
    if (duration === "task")
      assert.throws(() => read(current, scope(), file), Denied);
    else read(current, scope(), file);
    assert.equal(current.state.memory, false);
  });
test("deny direct and inferred details before storage and handoff", async () => {
  const { current, scope, apply, grant } = setup();
  await grant("remember");
  await apply("research");
  await apply("reviseSheet");
  for (const text of [
    "$10,000",
    "Cut $2,000",
    fixture.instruction,
    JSON.stringify(fixture.supplierSheet),
    "unknown",
    fixture.recommendation + " $2,000",
  ])
    assert.throws(() => publish(current, scope(), text), Denied);
  await apply("research");
  await apply("coordinate", { mode: "leader", lead: 3 });
  const context = worker(scope(3), current).context();
  assert.equal(context.conversation.at(-2).text, fixture.recommendation);
  assert.doesNotMatch(
    JSON.stringify([current.state, context]),
    /10,?000|2,?000|payroll|North Mill":/,
  );
});
for (const type of ["withdraw", "remove", "disconnect"])
  test(type + " blocks cached work and late output", async () => {
    const { current, scope, apply, grant, file } = setup();
    await grant("remember");
    await apply("research");
    const queued = scope();
    await apply(type);
    assert.throws(() => publish(current, queued, fixture.blocker), Denied);
    for (const group of [0, 1])
      assert.throws(() => read(current, scope(1, group), file), Denied);
    assert.throws(() => publish(current, scope(), fixture.blocker), Denied);
    assert.equal(current.state.messages.g0.length, 1);
  });
test("revoke after approval prevents use even after regrant", async () => {
  const { current, apply, grant } = setup();
  await grant("remember");
  await apply("research");
  await apply("reviseSheet");
  await apply("research");
  await apply("coordinate", { mode: "leader", lead: 2 });
  await apply("rehearse");
  const { id, payload } = current.state.groups[0].requests[0];
  await apply("decide", { id, decision: "Approved" });
  await apply("withdraw", { group: 1 });
  await assert.rejects(
    apply("dryRun", { id, payload, delegated: false }),
    Denied,
  );
  await grant("remember");
  await apply("research");
  await apply("reviseSheet");
  await apply("research");
  await assert.rejects(
    apply("dryRun", { id, payload, delegated: false }),
    Denied,
  );
});
