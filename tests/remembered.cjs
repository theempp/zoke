// Run through supplier.cjs against the default server under the offline guard.
const assert = require("node:assert/strict");

module.exports = async function remembered({
  send, project, allow, profile, quotes, file, state, reopen,
}) {
  const remember = { type: "rememberSupplierAccess", actor: 1, file, consent: true };
  const revoke = (id, status) => send({ type: "revokeRememberedAccess", id }, status);
  const add = (ids = [1, 2], isProject = true) => send({
    type: "group", name: "Launch", job: "Compare suppliers", ids,
    mode: "leader", lead: 2, project: isProject, saved: true,
  });
  const next = (group, status) => project(group, "nextTask", {}, status);
  const research = (group, status) => project(group, "research", {}, status);
  const team = group => state().groups[group];
  const consentId = () => state().rememberedSupplier.id;
  const approve = async group => {
    await project(group, "rehearse");
    const { id, payload } = team(group).requests[0];
    await project(group, "decide", { id, decision: "Approved" });
    return { id, payload, delegated: false };
  };

  await send({ type: "reset" });
  await send(remember, 403);
  await profile(true);
  await send({ type: "settings", memory: true, reminder: true });
  await next(0, 403);
  await send({ type: remember.type, actor: 1, file }, 400);
  for (const consent of [false, 1, "true"]) await send({ ...remember, consent }, 403);
  await send({ ...remember, actor: 2 }, 403);
  await send({ ...remember, file: "foreign/suppliers" }, 403);
  await send({ ...remember, group: 0 }, 400);
  await send(remember);
  const first = consentId();
  await send(remember, 409);
  await revoke("wrong-id", 403);
  await revoke(first);
  assert.equal(state().memory, true);
  assert.deepEqual(await quotes(0), []);
  await next(0, 403);

  await send({ type: "settings", memory: false, reminder: true });
  await add();
  await add();
  await add([2, 3]);
  await add([1, 2], false);
  await allow(1);
  await research(1);
  await send(remember);
  const paused = consentId();
  assert.equal(state().memory, false);
  await revoke(first, 403);
  await research(2, 403);
  await next(0);
  await research(0);
  await reopen(1);
  assert(!state().rememberedSupplier);
  await profile(true);
  await next(0, 403);
  await send(remember, 403);
  await revoke(paused, 403);
  await reopen();
  assert.equal(consentId(), paused);
  await next(3, 403);
  await next(4, 403);
  await next(2);
  await research(2);
  assert.deepEqual(await quotes(2), ["Mira"]);
  assert.equal(team(2).supplierTask.stage, "paused");
  assert.equal(team(0).supplierTask.stage, "paused");
  await revoke(paused);
  await reopen();
  await send({ type: "quote", revision: 1, price: 25, note: null });
  for (const group of [0, 2]) {
    assert.deepEqual(await quotes(group), []);
    await research(group, 403);
    await next(group, 403);
  }
  // An independent project checkpoint survives revocation of remembered access.
  await research(1);
  assert.equal(team(1).supplierTask.result.totalCents, 42500);
  await project(1, "finish");

  await send(remember);
  const approved = consentId();
  await next(1);
  assert.equal(team(1).supplierTask.duration, "project");
  await research(1);
  const local = await approve(1);
  await add(); // A project created after consent.
  await next(5);
  await research(5);
  const old = await approve(5);
  await next(2);
  await project(2, "withdraw");
  await next(2, 403);
  assert.deepEqual(await quotes(5), ["Mira"]);
  await allow(0, 200, "task");
  await send({ type: "settings", memory: true, reminder: true });
  await reopen();
  await next(2, 403);
  await revoke(approved);
  assert.equal(state().memory, true);
  assert.equal(team(5).requests[0].status, "Stale");
  assert.equal(team(1).requests[0].status, "Approved");
  await project(1, "dryRun", local);
  await research(0);
  await project(0, "finish");
  await send(remember);
  await next(5);
  await research(5);
  for (const delegated of [false, true])
    await project(5, "dryRun", { ...old, delegated }, 403);
  const fresh = await approve(5);
  assert.notEqual(fresh.id, old.id);
  const race = await Promise.all([false, true].map(delegated =>
    project(5, "dryRun", { ...fresh, delegated }, null)));
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
  await reopen();
  await project(5, "dryRun", fresh, 403);
  await revoke(consentId());
  const receipts = [...team(5).history, ...team(5).requests].filter(r => r.receipt?.dryRun);
  assert.deepEqual(receipts.map(r => r.id), [fresh.id]);

  await send(remember);
  await allow(2, 200, "task");
  await project(2, "finish");
  await next(2, 403);
  await next(5);
  await profile(false);
  await profile(true);
  await reopen();
  assert.equal(state().rememberedSupplier, null);
  await next(5, 403);
  await research(5, 403);
  await next(1, 403);
};
