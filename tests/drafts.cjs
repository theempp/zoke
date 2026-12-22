// Default-server integration test, run under the supplier suite's offline guard.
const assert = require("node:assert/strict");

module.exports = async function drafts({ send, state, reopen }) {
  await send({ type: "reset" });
  await send({ type: "quote", revision: 1, price: 25, note: null });
  await send({ type: "approveDraft", revision: 1 });
  const group = state().groups[0].id;
  const team = () => state().groups[0];
  const requests = () => team().requests;
  const approve = r => ({ type: "decide", group, id: r.id, decision: "Approved" });
  const use = (r, delegated = false) => ({
    type: "dryRun", group, id: r.id, payload: r.payload, delegated,
  });
  const edit = (r, changes) => ({
    type: "editProposal", group, id: r.id, revision: r.revision,
    payload: { ...r.payload, ...changes },
  });
  const rehearse = { type: "rehearse", group };
  await send({ type: "coordinate", group, mode: "chief", lead: null });
  await send({ type: "coordinate", group, mode: "leader", lead: 2 });
  await reopen();
  assert.equal(team().lead, 2);
  assert.equal(state().approved, true);
  assert.equal(state().revision, 1);
  await send(rehearse);
  await send({ type: "group", ids: [1, 2], name: "Other", job: "Another launch",
    mode: "leader", lead: 2, project: true, saved: true });
  const other = state().groups[1].id;
  await send({ ...rehearse, group: other });
  const otherRequests = () => state().groups[1].requests;
  for (const r of requests()) await send(approve(r));
  for (const r of otherRequests()) await send({ ...approve(r), group: other });
  const untouched = otherRequests();
  const [payment, post, contact] = requests();
  assert.equal(new Set(requests().map(r => r.draftId)).size, 3);
  const change = edit(payment, { amountCents: 2500 });
  await send({ ...change, group: other }, 403);
  await send({ ...change, revision: 0 }, 409);
  await send({ ...change, status: "Approved" }, 400);
  await send(edit(payment, {}), 409);
  for (const patch of [{ amountCents: -1 }, { amountCents: 1.5 }, { kind: "publish" },
    { currency: "EUR" }, { payee: "" }, { extra: true }])
    await send(edit(payment, patch), 400);

  const race = await Promise.all([send(change, null), send(change, null)]);
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
  const changed = requests()[0];
  assert.equal(changed.title, "Spend $25.00");
  assert.equal(changed.draftId, payment.draftId);
  assert.equal(changed.revision, payment.revision + 1);
  assert.notEqual(changed.id, payment.id);
  assert.equal(changed.status, "Pending");
  for (const field of ["expiresAt", "decidedAt", "approvedRevision", "receipt"])
    assert(!Object.hasOwn(changed, field));
  assert.deepEqual(team().history, [{ ...payment, status: "Stale" }]);
  await send(change, 403);
  await send(approve(payment), 403);
  await send(use(changed), 403);
  for (const delegated of [true, false]) await send(use(payment, delegated), 403);
  await send(edit(changed, { amountCents: payment.payload.amountCents }));
  const restored = requests()[0];
  assert.equal(restored.revision, 3);
  assert.deepEqual(restored.payload, payment.payload);
  await send(use(payment), 403);
  await send(use(restored), 403);
  await send({ ...approve(restored), actorId: state().agentIds[team().delegate] });
  await reopen();
  assert.equal(state().approved, true);
  assert.deepEqual(requests().slice(1), [post, contact]);
  assert.deepEqual(otherRequests(), untouched);
  await send(use(payment), 403);
  await send(use(restored), 403);
  await send(use(restored, true));
  const used = requests()[0];
  await send(edit(used, { amountCents: 2600 }), 409);

  await send(edit(post, { audience: "Subscribers" }));
  const editedPost = requests()[1];
  await send(approve(editedPost));
  await send(edit(contact, { content: "Please confirm delivery." }));
  await send(approve(requests()[2]));
  const [, independent, dependent] = requests();
  await send({ type: "quote", revision: 1, price: 30, note: "Shipping changed" });
  assert.equal(state().approved, false);
  assert.equal(requests()[2].status, "Stale");
  assert.deepEqual(otherRequests().map(r => r.status), ["Stale", "Approved", "Stale"]);
  await send(use(dependent), 403);
  await send(edit(dependent, { content: "Stale" }), 409);
  await send(rehearse);
  await send({ ...rehearse, group: other });
  await reopen();
  assert.deepEqual(requests().slice(0, 2), [used, independent]);
  assert.deepEqual(otherRequests()[1], untouched[1]);
  assert.equal(requests()[2].draftId, dependent.draftId);
  assert.equal(requests()[2].revision, dependent.revision + 1);
  assert.equal(requests()[2].quoteRevision, 2);
  assert.equal(requests()[2].status, "Pending");
  assert.deepEqual(requests()[2].payload, dependent.payload);
  await send(use(restored), 403);
  await send(use(post), 403);
  await send(use(dependent, true), 403);
  const attempts = await Promise.all([send(use(independent), null), send(use(independent), null)]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 409]);
  await reopen();
  await send(use(independent), 403);
  const all = [...team().history, ...requests()];
  assert.equal(all.filter(r => r.draftId === independent.draftId && r.receipt).length, 1);

  // Exercise actual pre-upgrade records, including a mismatched legacy revision.
  await reopen(db => {
    const rows = db.prepare("SELECT id,state FROM workspaces").all();
    for (const row of rows) {
      const s = JSON.parse(row.state);
      if (s.groups[0].id !== group) continue;
      for (const r of s.groups[1].requests) {
        delete r.draftId;
        delete r.approvedRevision;
        delete r.quoteRevision;
        r.revision = r.payload.kind === "contact" ? 1 : s.revision;
      }
      db.prepare("UPDATE workspaces SET state=?,version=version+1 WHERE id=?")
        .run(JSON.stringify(s), row.id);
    }
  });
  const [legacyPayment, legacyPost, stale] = otherRequests();
  assert.equal(stale.status, "Stale");
  assert.equal(legacyPayment.revision, 1);
  assert.equal(legacyPayment.quoteRevision, 2);
  assert.equal(legacyPost.expiresAt, untouched[1].expiresAt);
  await send({ ...use(legacyPost), group: other });
  await send({ ...approve(stale), group: other }, 409);
  await send({ ...approve(legacyPayment), group: other });
  await send({ type: "revoke", group: other, id: legacyPayment.id });
  await send({ ...edit(legacyPayment, { amountCents: 2700 }), group: other }, 409);
  await reopen();
  await send({ ...use(legacyPost), group: other }, 403);
  await send({ ...use(legacyPayment), group: other }, 403);
};
