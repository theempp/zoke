const { randomUUID } = require("node:crypto");
const { isDeepStrictEqual: equal } = require("node:util");
const { identify } = require("./identities.cjs");
const initial = require("./preview/sample.js");
class Denied extends Error {
  constructor(status) {
    super("Command denied");
    this.status = status;
  }
}
function requireThat(ok, status = 403) {
  if (!ok) throw new Denied(status);
}
const index = (n, list) => Number.isInteger(n) && n >= 0 && n < list.length;
const string = (v, max = 90) =>
  typeof v === "string" && v.trim() && v.length <= max;
const bool = (v) => typeof v === "boolean";
function fields(object, keys) {
  requireThat(equal(Object.keys(object).sort(), keys.sort()), 400);
}
// A string is an opaque ID, never a name, a numeric slot or a request
// to create an agent. Resolve it only against the authenticated workspace.
function agentIndex(s, ref) {
  if (typeof ref !== "string") return ref;
  const slot = s.agentIds?.indexOf(ref);
  requireThat(slot >= 0);
  return slot;
}

function groupIndex(s, ref) {
  if (typeof ref !== "string") return ref;
  const slot = s.groups.findIndex(g => g.id === ref);
  requireThat(slot >= 0);
  return slot;
}

function resolveCommand(s, input) {
  const c = { ...input };
  if ("group" in c) c.group = groupIndex(s, c.group);
  if (c.type === "profile" && "agent" in c) c.agent = agentIndex(s, c.agent);
  if (c.type === "rememberSupplierAccess" && "actor" in c)
    c.actor = agentIndex(s, c.actor);
  if (c.type === "group" && Array.isArray(c.ids))
    c.ids = c.ids.map(id => agentIndex(s, id));
  if (["group", "coordinate", "reviewLeadership"].includes(c.type) && "lead" in c)
    c.lead = agentIndex(s, c.lead);
  if (c.type === "message" && typeof c.room === "string" && /^[ag].{36}$/.test(c.room)) {
    const ref = c.room.slice(1);
    c.room = c.room[0] + (c.room[0] === "a" ? agentIndex(s, ref) : groupIndex(s, ref));
  }
  return c;
}

function leader(g) {
  return g.mode === "chief" ? 0 : g.mode === "leader" ? g.lead : null;
}
function executor(s, g) {
  return g.projectKind === "supplier" ? agentIndex(s, g.projectActorId) : leader(g);
}
function coordination(g, mode, lead) {
  requireThat(["chief", "leader", "collaborative"].includes(mode), 400);
  requireThat(mode === "leader" ? g.ids.includes(lead) : lead === null);
  Object.assign(g, { mode, lead });
}
function log(s, room, text, reply = true) {
  (s.messages[room] ??= []).push(reply ? { text, reply } : { text });
}
function proposals() {
  return [
    {
      title: "Spend $20",
      payload: {
        kind: "payment",
        amountCents: 2000,
        currency: "USD",
        payee: "North Mill",
        purpose: "One sample shirt",
      },
    },
    {
      title: "Publish a post",
      payload: {
        kind: "publish",
        channel: "Kite page",
        audience: "Public",
        content: "Our first collection comes in ivory, blue and navy.",
      },
    },
    {
      title: "Contact a supplier",
      payload: {
        kind: "contact",
        channel: "Email",
        recipient: "samples@northmill.example",
        content: "Can you confirm shipping for 50 shirts?",
      },
    },
  ];
}
function findRequest(g, id) {
  const r = g.requests?.find((r) => r.id === id);
  requireThat(r, 403);
  return r;
}

// North Mill payment and contact decisions depend on the shared quote.
// The sample launch announcement is independently reviewed.
function quoteRevision(s, payload, g) {
  if (g.projectKind === "supplier") return g.projectQuote?.revision ?? 0;
  return payload.kind === "publish" ? null : s.revision;
}

// Pre-draft stores used revision for the quote. Derive a stable first draft
// from each request ID, retaining its original decision, expiry and receipt.
function upgradeDrafts(s) {
  for (const g of s.groups) {
    for (const r of [...(g.requests || []), ...(g.history || [])]) {
      // Older approvals did not identify the executor. Never infer one from a name.
      if (r.status === "Approved" && !r.approvedActorId) r.status = "Stale";
      if (Object.hasOwn(r, "draftId")) continue;
      if (r.revision !== s.revision && ["Pending", "Approved"].includes(r.status))
        r.status = "Stale";
      r.draftId = "draft-" + r.id;
      r.quoteRevision = r.payload.kind === "publish" ? null : r.revision;
      r.revision = 1;
      if (r.status === "Approved" || r.status === "Used") r.approvedRevision = 1;
    }
  }
  return s;
}

function currentDraft(s, r, g) {
  return Number.isSafeInteger(r.revision) && r.revision > 0 &&
    r.quoteRevision === quoteRevision(s, r.payload, g) &&
    (r.status !== "Approved" || r.approvedRevision === r.revision);
}

// The draft persists through edits. Each decision ID authorizes only one
// immutable version. Expiry renewal replaces the decision without an edit.
function pendingRequest(current, g, proposal, previous, renewal = false) {
  const s = current.state, actor = executor(s, g);
  requireThat(actor !== null);
  const id = (current.newId || randomUUID)();
  const { title, payload } = proposal;
  const draftId = previous?.draftId ?? "draft-" + id;
  const revision = previous ? previous.revision + (renewal ? 0 : 1) : 1;
  if (payload.kind === "contact")
    currentSupplierRun(g)?.drafts.push({ requestId: id, draftId, revision });
  if (previous) {
    (g.history ??= []).push({ ...previous, status: renewal ? "Expired" : "Stale" });
  }
  return {
    id, title, payload, leader: s.agents[actor][0], leaderId: s.agentIds?.[actor],
    draftId, revision,
    quoteRevision: quoteRevision(s, payload, g),
    status: "Pending",
  };
}

function editProposal(current, g, r, revision, payload) {
  requireThat(leader(g) !== null && !g.projectKind);
  if (g.supplierTask) requireReview(current, g);
  requireThat(["Pending", "Approved"].includes(r.status) &&
    currentDraft(current.state, r, g) && r.revision === revision &&
    (r.status !== "Approved" || (current.now || Date.now)() < r.expiresAt), 409);
  requireThat(payload && typeof payload === "object" && !Array.isArray(payload) &&
    payload.kind === r.payload.kind, 400);
  fields(payload, Object.keys(r.payload));
  requireThat(!equal(payload, r.payload), 409);
  let title = r.title;
  switch (payload.kind) {
    case "payment":
      requireThat(Number.isSafeInteger(payload.amountCents) && payload.amountCents > 0 &&
        payload.currency === "USD" && string(payload.payee) && string(payload.purpose, 500), 400);
      title = "Spend $" + (payload.amountCents / 100).toFixed(2);
      break;
    case "publish":
      requireThat(string(payload.channel) && string(payload.audience) && string(payload.content, 500), 400);
      break;
    case "contact":
      requireThat(payload.channel === "Email" && string(payload.content, 500) &&
        ["samples@northmill.example", "orders@northmill.example"].includes(payload.recipient), 400);
      if (g.supplierTask) {
        // A reviewed supplier result determines both the supplier and total.
        requireThat(g.supplierTask.result.supplier === "North Mill" &&
          payload.content === r.payload.content && payload.recipient === "orders@northmill.example");
      }
      break;
    default:
      throw new Denied(400);
  }
  g.requests[g.requests.indexOf(r)] = pendingRequest(current, g,
    { title, payload: structuredClone(payload) }, r);
}

// Only the server constructs worker identities. A queued job retains its original
// workspace, group, principal and version. No owner operations are exposed here.
function worker(scope, current) {
  const { workspace, version } = scope;
  const s = current.state;
  requireThat(
    workspace === current.workspace && version === current.version,
    403,
  );
  const group = groupIndex(s, scope.group);
  const actor = agentIndex(s, scope.actor);
  requireThat(index(group, s.groups) && index(actor, s.agents));
  const g = s.groups[group],
    lead = leader(g);
  requireThat(g.ids.includes(actor) || actor === lead);
  const name = s.agents[actor][0];
  const taskId = g.supplierTask?.id;
  const canReadQuotes = () => {
    const job = g.supplierTask;
    if (g.projectKind) return g.projectKind === "supplier" &&
      job?.active === true && job.id === taskId && job.group === group &&
      job.actor === actor && g.projectActorId === s.agentIds?.[actor] &&
      job.file === workspace + "/suppliers";
    if (s.agents[actor][3] !== true) return false;
    // Once scoped access is used, revocation must never restore the
    // original sample's profile-only quote access.
    if (!job) return group === 0 && !Object.hasOwn(s, "rememberedSupplier") &&
      !s.groups.some(team => team.supplierTask && !team.projectKind);
    if (!job.active || job.id !== taskId || job.actor !== actor ||
        (job.group ?? 0) !== group || !supplierEligible(current, group, job))
      return false;
    if (job.duration === "remember")
      return rememberedAllowed(current, group) && job.consentId === s.rememberedSupplier.id;
    if (job.duration === "project") return projectAllowed(current, group);
    return job.duration === "task" || (group === 0 && job.duration === undefined);
  };
  const preference = actor === 0 && s.memory ? "Short summaries" : null;
  return {
    access() {
      return { name, agentId: s.agentIds?.[actor], quotes: canReadQuotes(), preference, coordinates: actor === lead };
    },
    context() {
      return structuredClone({
        job: g.job,
        assignment: g.projectKind
          ? (g.projectActorId === s.agentIds?.[actor] ? g.projectInstruction : undefined)
          : g.assignment,
        conversation: s.messages["g" + group] || [],
        pending: (g.requests || [])
          .filter((r) => r.status === "Pending")
          .map((r) => r.title),
        preference,
      });
    },
    source(key) {
      current.requireFresh?.();
      requireThat(key === "quotes" && canReadQuotes());
      return {
        northMill: 8,
        shipping: g.projectKind ? g.projectQuote?.price ?? null : s.price,
        ridge: 8.5,
        ridgeShipping: 12,
        field: 9,
        fieldShipping: 0,
      };
    },
    rehearse() {
      requireThat(!g.projectKind);
      if (g.supplierTask) requireReview(current, g);
      requireThat(actor === leader(g) &&
        (!g.requests || g.requests.some(r => r.status === "Stale")));
      const member = g.ids.find((n) => n !== actor);
      if (!g.requests && member !== undefined) {
        const assignee = s.agents[member][0];
        g.delegate = member;
        g.assignment = {
          assignee: member,
          task: "First draft",
          progress: "Revision requested",
        };
        for (const text of [
          `Assigned the first draft to ${assignee}.`,
          "Scheduled a team review after " + assignee + " finishes.",
          `Asked ${assignee} to revise the draft before review.`,
        ])
          log(s, "g" + group, name + " · Sample work — " + text);
      }
      let drafts = proposals();
      if (g.supplierTask) drafts = [supplierDraft(g.supplierTask.result)];
      if (!g.requests) {
        g.requests = drafts.map(p => pendingRequest(current, g, p));
      } else {
        // Refresh only stale items. Keep decisions, receipts and handoff
        // restrictions on every other item, including terminal ones.
        g.requests = g.requests.map(r => r.status === "Stale"
          ? pendingRequest(current, g, g.supplierTask && r.quoteRevision !== s.revision ? drafts[0] : r, r)
          : r);
      }
    },
    dryRun(id, payload, uncertain = false) {
      const startedAt = g.supplierTask && (current.now || Date.now)();
      if (g.supplierTask) requireReview(current, g);
      const coordinator = executor(s, g);
      requireThat(coordinator !== null &&
        (actor === coordinator || (!g.projectKind && actor === g.delegate && g.ids.includes(actor))));
      const r = findRequest(g, id);
      requireThat(
        r.status === "Approved" &&
          r.approvedActorId === (s.agentIds?.[actor] ?? actor) &&
          currentDraft(s, r, g) &&
          (current.now || Date.now)() < r.expiresAt &&
          equal(r.payload, payload),
      );
      if (uncertain) {
        requireThat(current.confirmedAttempts && g.supplierTask && payload.kind === "contact");
        r.status = "Verify";
        r.attempt = { id: randomUUID(), at: (current.now || Date.now)() };
        recordSimulation(g, r, startedAt);
        return;
      }
      // Terminal local receipt. There is deliberately no network or tool dispatch.
      r.status = "Used";
      r.receipt = { actor, at: (current.now || Date.now)(), dryRun: true };
      if (g.supplierTask) recordSimulation(g, r, startedAt);
    },
  };
}
// Group slots are append-only until workspace reset. Kite is the built-in
// project and predates the project flag on owner-created groups.
function supplierEligible(current, group, grant) {
  const g = current.state.groups[group];
  return !g.projectKind && (group === 0 || g.project === true) &&
    grant?.actor === 1 && g.ids.includes(grant.actor) &&
    grant.file === current.workspace + "/suppliers" &&
    current.state.agents[grant.actor][3] === true;
}

function projectAllowed(current, group) {
  const grant = current.state.groups[group].supplierGrant;
  return grant?.group === group && supplierEligible(current, group, grant);
}

function rememberedAllowed(current, group) {
  const consent = current.state.rememberedSupplier;
  return supplierEligible(current, group, consent) &&
    !consent.excludedGroups.includes(group);
}

// A narrower local choice must not fall back to the workspace consent.
function excludeRemembered(current, group) {
  if (rememberedAllowed(current, group))
    current.state.rememberedSupplier.excludedGroups.push(group);
}

function revokeRemembered(s) {
  // null distinguishes revoked consent from an untouched legacy workspace.
  s.rememberedSupplier = null;
  for (const g of s.groups)
    if (g.supplierTask?.duration === "remember") invalidateSupplier(g, true);
}

function supplierAccess(current, g) {
  const { state, workspace, version } = current;
  const group = state.groups.indexOf(g);
  const job = g.supplierTask;
  requireThat(job?.active && job.file === workspace + "/suppliers");
  return worker({ workspace, version, group, actor: job.actor }, current)
    .source("quotes");
}

function startSupplier(current, group, duration) {
  const g = current.state.groups[group];
  requireThat(!g.supplierTask?.active &&
    !g.requests?.some(r => ["Pending", "Approved", "Verify"].includes(r.status)), 409);
  const file = current.workspace + "/suppliers";
  if (duration === "project") g.supplierGrant = { group, actor: 1, file };
  if (duration === "task") {
    delete g.supplierGrant;
    excludeRemembered(current, group);
  }
  if (g.requests) (g.history ??= []).push(...g.requests);
  delete g.requests;
  delete g.delegate;
  delete g.assignment;
  g.supplierTask = {
    id: randomUUID(), active: true, actor: 1, group, file,
    duration, stage: "ready",
  };
  if (duration === "remember")
    g.supplierTask.consentId = current.state.rememberedSupplier.id;
  supplierAccess(current, g);
}

function requireReview(current, g) {
  const job = g.supplierTask;
  const revision = g.projectKind ? g.projectQuote?.revision : current.state.revision;
  requireThat(job.stage === "review" && job.result.revision === revision);
  supplierAccess(current, g);
}

// Owner history lives in the same versioned workspace write as the receipt.
// Worker context never includes this ledger, even for the assigned researcher.
function currentSupplierRun(g) {
  const run = g.supplierRuns?.at(-1);
  if (run && run.id === g.supplierTask?.runId && run.taskId === g.supplierTask.id)
    return run;
}

function startSupplierRun(g) {
  const run = { id: randomUUID(), taskId: g.supplierTask.id, attempts: [], drafts: [] };
  (g.supplierRuns ??= []).push(run);
  g.supplierTask.runId = run.id;
  return run;
}

function supplierTotals(g) {
  const attempts = g.supplierRuns.flatMap(run => run.attempts);
  const accepted = g.supplierRuns.filter(run => run.acceptedAt != null).length;
  // Include unsuccessful attempts. A quote price is never the cost of doing work.
  const knownCostCents = attempts.reduce((total, a) => total + (a.costCents ?? 0), 0);
  const unknownCosts = attempts.filter(a => a.costCents == null).length;
  const totalCostCents = unknownCosts ? null : knownCostCents;
  g.supplierTotals = {
    attempts: attempts.length, accepted, knownCostCents, unknownCosts, totalCostCents,
    costPerAcceptedCents: accepted && totalCostCents !== null ? totalCostCents / accepted : null,
    elapsedMs: attempts.reduce((total, a) => total + a.elapsedMs, 0),
    simulations: attempts.filter(a => a.outcome === "simulated").length,
    liveCompletions: 0,
  };
}

function recordAttempt(g, run, kind, outcome, startedAt, endedAt, id = randomUUID()) {
  const retry = run.attempts.filter(a => a.kind === kind).length;
  run.attempts.push({
    id, kind, outcome, retry, startedAt, endedAt,
    elapsedMs: Math.max(0, endedAt - startedAt), costCents: null,
  });
  supplierTotals(g);
}

function recordComparison(current, g, sheet, startedAt) {
  const job = g.supplierTask;
  const revision = g.projectKind ? g.projectQuote?.revision ?? 0 : current.state.revision;
  const prior = currentSupplierRun(g);
  const run = prior?.attempts.at(-1)?.outcome === "missingShipping" ? prior : startSupplierRun(g);
  const endedAt = (current.now || Date.now)();
  recordAttempt(g, run, "compare", job.result ? "compared" : "missingShipping", startedAt, endedAt);
  // Filling in the first shipping price need not advance the source revision.
  // Keep the exact inputs for each attempt, including the original null.
  run.attempts.at(-1).evidence = {
    source: "quotes", revision, pricesUSD: { ...sheet },
    result: job.result ? structuredClone(job.result) : null,
  };
}

function recordSimulation(g, r, startedAt) {
  // A pre-history draft may still have valid approval. Record only observed work.
  const run = currentSupplierRun(g) ?? startSupplierRun(g);
  const end = r.attempt ?? r.receipt;
  recordAttempt(g, run, "dryRun", r.attempt ? "unverified" : "simulated",
    startedAt, end.at, end.id);
  run.attempts.at(-1).evidence = {
    requestId: r.id, draftId: r.draftId, revision: r.revision, quoteRevision: r.quoteRevision,
  };
}

function invalidateSupplier(g, stop) {
  const job = g.supplierTask;
  if (!job?.active) return;
  const run = currentSupplierRun(g);
  if (run) run.closedReason = stop ? "accessEnded" : "quoteChanged";
  delete job.runId;
  if (stop) job.active = false;
  delete g.voice;
  job.stage = stop ? "closed" : "ready";
  delete job.result;
  delete job.checkpoint;
  for (const r of g.requests || [])
    if (["Pending", "Approved"].includes(r.status)) r.status = "Stale";
}

// Offline transcript adapter. A separate completion step gives stop and edits
// a durable boundary before computation. No transcript or client result is saved.
function zokiVoice(current, g, c) {
  requireThat(g.projectKind === "supplier" && typeof c.actorId === "string" &&
    g.projectActorId === c.actorId && g.ids.includes(agentIndex(current.state, c.actorId)));
  const sheet = supplierAccess(current, g);
  const v = g.voice;
  requireThat(equal(c.run, v ? { id: v.id, revision: v.revision } : null), 409);
  const finish = c.type === "zokiFinish";
  requireThat(finish || string(c.text), 400);
  const text = finish ? "" : c.text.trim().toLowerCase().replace(/[.!?]+$/, "").trim();
  if (text === "compare quotes") {
    requireThat(v?.status !== "queued" && sheet.shipping !== null && g.projectQuote, 409);
    g.voice = {
      id: randomUUID(), revision: 1, quantity: 50, status: "queued",
      task: g.supplierTask.id, sourceRevision: g.projectQuote.revision,
      reply: "Queued a comparison for 50 shirts."
    };
    return;
  }
  requireThat(v && v.task === g.supplierTask.id, 409);
  if (text === "status" || text === "what are you checking") {
    if (v.status === "queued") v.reply = "Waiting to compare quotes for " + v.quantity + " shirts.";
    return;
  }
  requireThat(v.status === "queued", 409);
  if (text === "stop" || text === "cancel") {
    v.status = "cancelled";
    v.reply = "Stopped the comparison.";
    return;
  }
  requireThat(v.sourceRevision === g.projectQuote?.revision && sheet.shipping !== null, 409);
  if (finish || text === "show result") {
    const result = compareQuotes(sheet, v.sourceRevision, true, v.quantity);
    v.status = "completed";
    v.result = result;
    v.reply = result.supplier + " is cheapest for " + v.quantity + " shirts at $" +
      (result.totalCents / 100).toFixed(2) + ".";
    return;
  }
  const correction = /^use ([1-9][0-9]{0,3}) shirts?(?: instead)?$/.exec(text);
  requireThat(correction, 400);
  const quantity = Number(correction[1]);
  requireThat(v.quantity !== quantity, 409);
  v.quantity = quantity;
  v.revision++;
  v.reply = "Updated the comparison to " + quantity + " shirts.";
}

function command(current, input) {
  const s = current.state;
  const c = resolveCommand(s, input);
  const check = (...args) => fields(c, ["type", ...args]);
  const group = () => {
    requireThat(index(c.group, s.groups));
    return s.groups[c.group];
  };
  const agent = (actor) =>
    worker(
      {
        workspace: current.workspace,
        version: current.version,
        group: c.group,
        actor,
      },
      current,
    );
  switch (c.type) {
    case "zokiVoice":
    case "zokiFinish":
      check("group", "actorId", "run", ...(c.type === "zokiVoice" ? ["text"] : []));
      requireThat(typeof input.group === "string", 400);
      zokiVoice(current, group(), c);
      break;
    case "projectAssignment": {
      check("group", "actorId", "kind", "task");
      const g = group(), actor = agentIndex(s, c.actorId);
      requireThat(g.project === true && typeof c.actorId === "string" &&
        g.ids.includes(actor));
      requireThat(["supplier", "photography"].includes(c.kind) && string(c.task), 400);
      requireThat((!g.projectKind || g.projectKind === c.kind) &&
        (!g.projectActorId || g.projectActorId === c.actorId) &&
        (g.projectKind || (!g.supplierTask && !g.supplierGrant && !g.requests)), 409);
      g.projectKind = c.kind;
      g.projectActorId = c.actorId;
      g.projectInstruction = c.task.trim();
      break;
    }
    case "projectQuoteAccess": {
      check("group", "actorId", "allow");
      const g = group(), actor = agentIndex(s, c.actorId);
      requireThat(g.projectKind === "supplier" && g.projectActorId === c.actorId &&
        g.ids.includes(actor));
      requireThat(bool(c.allow), 400);
      if (!c.allow) {
        invalidateSupplier(g, true);
        break;
      }
      requireThat(!g.supplierTask?.active &&
        !g.requests?.some(r => r.status === "Verify"), 409);
      g.supplierTask = {
        id: randomUUID(), active: true, actor, group: c.group,
        file: current.workspace + "/suppliers", stage: "ready", duration: "task",
      };
      supplierAccess(current, g);
      break;
    }
    case "projectShipping":
    case "projectCompare": {
      const startedAt = (current.now || Date.now)();
      const editing = c.type === "projectShipping";
      check("group", "actorId", ...(editing ? ["price"] : []));
      const g = group();
      requireThat(g.projectKind === "supplier" && g.projectActorId === c.actorId);
      const sheet = supplierAccess(current, g);
      const previous = g.requests?.[0];
      requireThat(previous?.status !== "Verify", 409);
      if (editing) {
        requireThat(Number.isFinite(c.price) && c.price >= 0 && c.price <= 9999 &&
          Number(c.price.toFixed(2)) === c.price, 400);
        requireThat(sheet.shipping !== c.price, 409);
        delete g.voice;
        g.projectQuote = { price: c.price, revision: (g.projectQuote?.revision ?? 0) + 1 };
        sheet.shipping = c.price;
      }
      if (!editing) requireThat(!["Pending", "Approved"].includes(previous?.status), 409);
      if (sheet.shipping === null) {
        requireThat(g.supplierTask.stage === "ready", 409);
        g.supplierTask.stage = "paused";
        recordComparison(current, g, sheet, startedAt);
        break;
      }
      const prior = currentSupplierRun(g);
      if (prior && g.supplierTask.stage === "review")
        prior.closedReason = editing ? "quoteChanged" : "newComparison";
      const result = compareQuotes(sheet, g.projectQuote.revision, true);
      Object.assign(g.supplierTask, { stage: "review", result });
      recordComparison(current, g, sheet, startedAt);
      if (editing && previous && ["Declined", "Used", "Revoked"].includes(previous.status))
        break;
      const draft = supplierDraft(result);
      if (previous && ["Pending", "Approved", "Stale"].includes(previous.status)) {
        g.requests = [pendingRequest(current, g, draft, previous)];
      } else {
        if (g.requests) (g.history ??= []).push(...g.requests);
        g.requests = [pendingRequest(current, g, draft)];
      }
      break;
    }
    case "photographyPlan":
    case "photographySession": {
      const plan = c.type === "photographyPlan";
      const g = group();
      requireThat(g.projectKind === "photography" && g.projectActorId === c.actorId &&
        g.ids.includes(agentIndex(s, c.actorId)));
      if (plan) {
        check("group", "actorId", "dates");
        requireThat(!g.practice, 409);
        requireThat(Array.isArray(c.dates) && c.dates.length === 3 &&
          c.dates.every(practiceDate) && c.dates[0] < c.dates[1] && c.dates[1] < c.dates[2], 400);
        const exercises = [
          "Framing · Photograph one subject from three viewpoints",
          "Light · Compare the same scene in shade and direct light",
          "Motion · Compare a still subject and a moving subject",
        ];
        g.practice = exercises.map((exercise, i) => ({
          id: randomUUID(), exercise, date: c.dates[i], complete: false,
        }));
      } else {
        const moving = Object.hasOwn(c, "date");
        check("group", "actorId", "id", ...(moving ? ["date"] : []));
        const session = g.practice?.find(item => item.id === c.id);
        requireThat(session && !session.complete, 409);
        if (moving) {
          requireThat(practiceDate(c.date) && !g.practice.some(item => item.date === c.date), 400);
          session.date = c.date;
        } else session.complete = true;
      }
      break;
    }
    case "rememberSupplierAccess": {
      check("actor", "file", "consent");
      requireThat(c.consent === true && c.actor === 1 &&
        c.file === current.workspace + "/suppliers" && s.agents[1][3] === true);
      requireThat(!s.rememberedSupplier, 409);
      s.rememberedSupplier = {
        id: randomUUID(), actor: c.actor, file: c.file,
        grantedAt: (current.now || Date.now)(), excludedGroups: [],
      };
      break;
    }
    case "revokeRememberedAccess": {
      check("id");
      requireThat(s.rememberedSupplier && s.rememberedSupplier.id === c.id);
      revokeRemembered(s);
      break;
    }
    case "grant": {
      check("group", "file", "duration");
      group();
      requireThat(["task", "project"].includes(c.duration) &&
        supplierEligible(current, c.group, { actor: 1, file: c.file }));
      startSupplier(current, c.group, c.duration);
      break;
    }
    case "nextTask": {
      check("group");
      const g = group();
      // Bind the task to exactly one source of authority for its lifetime.
      if (g.supplierGrant) {
        requireThat(projectAllowed(current, c.group));
        startSupplier(current, c.group, "project");
      } else {
        requireThat(rememberedAllowed(current, c.group));
        startSupplier(current, c.group, "remember");
      }
      break;
    }
    case "withdraw": {
      check("group");
      const g = group();
      requireThat(g.supplierTask?.active || g.supplierGrant || rememberedAllowed(current, c.group));
      excludeRemembered(current, c.group);
      delete g.supplierGrant;
      invalidateSupplier(g, true);
      break;
    }
    case "finish":
    case "cancel": {
      check("group");
      const g = group();
      requireThat(g.supplierTask?.active);
      invalidateSupplier(g, true);
      break;
    }
    case "research": {
      const startedAt = (current.now || Date.now)();
      check("group");
      const g = group(), job = g.supplierTask;
      requireThat(job?.active && !g.projectKind);
      const sheet = supplierAccess(current, g);
      if (job.stage === "paused") {
        requireThat(job.checkpoint?.task === job.id &&
          job.checkpoint.revision === s.revision && sheet.shipping !== null, 409);
      } else requireThat(job.stage === "ready", 409);
      if (sheet.shipping === null) {
        job.stage = "paused";
        job.checkpoint = { task: job.id, revision: s.revision };
        recordComparison(current, g, sheet, startedAt);
        log(s, "g" + c.group, "What does North Mill charge for shipping?");
        break;
      }
      const result = compareQuotes(sheet, s.revision);
      supplierAccess(current, g);
      delete job.checkpoint;
      job.stage = "review";
      job.result = result;
      recordComparison(current, g, sheet, startedAt);
      log(s, "g" + c.group, "Supplier comparison ready for review.");
      break;
    }
    case "acceptSupplierResult": {
      check("group", "runId");
      const g = group(), run = currentSupplierRun(g);
      requireThat(run && run.id === c.runId && run.acceptedAt == null &&
        run.attempts.some(a => a.outcome === "compared"), 409);
      requireReview(current, g);
      run.acceptedAt = (current.now || Date.now)();
      supplierTotals(g);
      break;
    }
    case "editProposal": {
      check("group", "id", "revision", "payload");
      const g = group();
      editProposal(current, g, findRequest(g, c.id), c.revision, c.payload);
      break;
    }
    case "editRecipient": {
      check("group", "id", "recipient");
      const g = group(), r = findRequest(g, c.id);
      requireThat(g.supplierTask && r.payload.kind === "contact" &&
        c.recipient === "orders@northmill.example" && r.payload.recipient !== c.recipient);
      editProposal(current, g, r, r.revision, { ...r.payload, recipient: c.recipient });
      break;
    }
    case "reset":
      check();
      return s.agentIds ? identify(initial()) : initial();
    case "settings":
      check("memory", "reminder");
      requireThat(bool(c.memory) && bool(c.reminder), 400);
      s.memory = c.memory;
      s.reminder = c.reminder;
      break;
    case "rename":
      check("name");
      requireThat(string(c.name), 400);
      s.agents[0][0] = c.name;
      break;
    case "profile": {
      check("agent", "name", "role", "task", "source", "color");
      const i = c.agent;
      requireThat(
        (index(i, s.agents) || i === s.agents.length) &&
          string(c.name) &&
          string(c.role) &&
          string(c.task) &&
          bool(c.source) &&
          Number.isInteger(c.color) &&
          c.color >= 0 &&
          c.color < 5,
        400,
      );
      requireThat(i !== 0 || c.role === s.agents[0][1]);
      if (i === s.agents.length && s.agentIds) s.agentIds.push(randomUUID());
      s.agents[i] = [c.name, c.role, c.task, c.source];
      s.colors[i] = c.color;
      if (i === 1 && !c.source) {
        if (s.rememberedSupplier) revokeRemembered(s);
        for (const g of s.groups) {
          if (g.projectKind) continue;
          delete g.supplierGrant;
          invalidateSupplier(g, true);
        }
      }
      break;
    }
    case "group": {
      check("ids", "name", "job", "mode", "lead", "saved", "project");
      const { ids, name, job, saved, project } = c;
      requireThat(
        bool(project) &&
          bool(saved) &&
          string(name) &&
          string(job) &&
          Array.isArray(ids) &&
          ids.length >= (project ? 1 : 2) &&
          new Set(ids).size === ids.length &&
          ids.every((n) => index(n, s.agents)),
        400,
      );
      const g = { ids, name, job, saved, project };
      coordination(g, c.mode, c.lead);
      if (s.agentIds) g.id = randomUUID();
      s.groups.push(g);
      break;
    }
    case "saveTeam":
      check("group");
      group().saved = true;
      break;
    case "cancelLeadership":
      check("confirmation");
      requireThat(current.leadershipReview?.confirmation === c.confirmation &&
        current.leadershipReview.version === current.version);
      return null;
    case "reviewLeadership":
    case "coordinate": {
      const preview = c.type === "reviewLeadership";
      if (!preview) requireThat(typeof c.confirmation === "string");
      check("group", "mode", "lead", ...(preview ? [] : ["confirmation"]));
      const g = group(), candidate = { ...g };
      coordination(candidate, c.mode, c.lead);
      const person = i => i === null ? null : { id: s.agentIds[i], name: s.agents[i][0] };
      const before = leader(g);
      const choice = { group: g.id, mode: c.mode, from: person(before), to: person(leader(candidate)) };
      if (preview) return choice;
      requireThat(equal(current.leadershipReview, {
        confirmation: c.confirmation, version: current.version, ...choice,
      }));
      Object.assign(g, candidate);
      const after = leader(g);
      if (before === after) break;
      delete g.delegate;
      for (const r of g.requests || [])
        if (r.status === "Approved") r.status = "Stale";
      if (before !== null && !g.ids.includes(before)) g.ids.push(before);
      const update =
        after === null
          ? "The team now works collaboratively."
          : s.agents[after][0] + " now coordinates this team.";
      log(
        s,
        "g" + c.group,
        update +
          (before === null
            ? ""
            : " " + s.agents[before][0] + " remains a team member."),
      );
      break;
    }
    case "message": {
      check("room", "text");
      const { room, text } = c;
      requireThat(
        string(text, 500) &&
          typeof room === "string" &&
          (room === "t" ||
            (/^[ag](0|[1-9]\d*)$/.test(room) &&
              index(
                Number(room.slice(1)),
                room[0] === "a" ? s.agents : s.groups,
              ))),
        400,
      );
      log(s, room, text, false);
      if (room === "a0") {
        const answer = /group|team/i.test(text)
          ? "Choose New group chat, pick two agents and tell them how to split the work. Save the team to use it again."
          : !s.agents[0][3] ||
              (!s.groups[0].ids.includes(0) && leader(s.groups[0]) !== 0)
            ? "Open Inbox to see what needs a decision. You can review the supplier comparison there."
            : s.price === null
              ? "Start with the missing shipping cost in Inbox. Open the comparison and enter a sample amount to see the total."
              : "Open the supplier comparison in Inbox. Check the totals and decide whether to revise or approve the draft.";
        log(s, room, s.memory ? answer.split(". ")[0] + "." : answer);
      }
      break;
    }
    case "quote": {
      check("revision", "price", "note");
      requireThat(c.revision === s.revision, 409);
      requireThat(
        Number.isFinite(c.price) &&
          c.price >= 0 &&
          c.price <= 9999 &&
          Number(c.price.toFixed(2)) === c.price,
        400,
      );
      if (s.price === null) requireThat(c.note === null, 400);
      else {
        requireThat(string(c.note), 400);
        s.notes.push("v" + ++s.revision + " · " + c.note);
      }
      if (s.price !== null)
        for (const g of s.groups) if (!g.projectKind) invalidateSupplier(g, false);
      s.price = c.price;
      s.approved = false;
      for (const g of s.groups)
        if (g.requests && !g.projectKind) {
          for (const r of g.requests)
            if (r.quoteRevision !== null && ["Pending", "Approved"].includes(r.status))
              r.status = "Stale";
        }
      break;
    }
    case "approveDraft":
      check("revision");
      requireThat(
        c.revision === s.revision && s.price !== null && !s.approved,
        409,
      );
      s.approved = true;
      break;
    case "rehearse": {
      check("group");
      const g = group();
      agent(leader(g)).rehearse();
      break;
    }
    case "decide": {
      const explicit = Object.hasOwn(c, "actorId");
      check("group", "id", "decision", ...(explicit ? ["actorId"] : []));
      if (explicit) requireThat(typeof c.actorId === "string" && c.decision === "Approved", 400);
      const g = group(), r = findRequest(g, c.id);
      requireThat(r.status === "Pending" && currentDraft(s, r, g), 409);
      requireThat(["Approved", "Declined"].includes(c.decision), 400);
      if (c.decision === "Approved" && group().supplierTask)
        requireReview(current, group());
      if (c.decision === "Approved") {
        const lead = executor(s, g);
        // Pending proposals survive a transfer. An old implicit approval
        // must not silently select the new coordinator.
        requireThat(explicit || !s.agentIds || r.leaderId === s.agentIds[lead]);
        const actor = explicit ? agentIndex(s, c.actorId) : lead;
        requireThat(index(lead, s.agents) && (actor === lead || (!g.projectKind && actor === g.delegate)));
        r.approvedActorId = s.agentIds?.[actor] ?? actor;
        r.approvedRevision = r.revision;
      }
      r.status = c.decision;
      r.decidedAt = (current.now || Date.now)();
      if (r.status === "Approved") r.expiresAt = r.decidedAt + 3600000;
      break;
    }
    case "renew": {
      check("group", "id");
      const g = group(),
        r = findRequest(g, c.id);
      requireThat(
        executor(s, g) !== null &&
          r.status === "Approved" &&
          currentDraft(s, r, g) && r.expiresAt <= (current.now || Date.now)(),
        409,
      );
      if (g.supplierTask) requireReview(current, g);
      g.requests[g.requests.indexOf(r)] = pendingRequest(current, g, r, r, true);
      break;
    }
    case "revoke": {
      check("group", "id");
      const r = findRequest(group(), c.id);
      requireThat(r.status === "Approved", 409);
      r.status = "Revoked";
      break;
    }
    case "verifyDispatch": {
      check("group", "id");
      const r = findRequest(group(), c.id);
      requireThat(r.status === "Verify", 409);
      // Only trusted simulator evidence can resolve a lost acknowledgement.
      requireThat(current.confirmedAttempts?.has(r.attempt.id), 409);
      const g = group();
      const attempt = g.supplierRuns?.flatMap(run => run.attempts)
        .find(a => a.id === r.attempt.id && a.evidence.requestId === r.id);
      if (attempt) {
        attempt.outcome = "simulated";
        attempt.verifiedAt = (current.now || Date.now)();
        supplierTotals(g);
      }
      r.receipt = { actor: agentIndex(s, r.approvedActorId), at: r.attempt.at, dryRun: true };
      r.status = "Used";
      break;
    }
    case "simulateUncertainDispatch":
    case "dryRun": {
      check("group", "id", "payload", "delegated");
      requireThat(bool(c.delegated), 400);
      const g = group();
      agent(c.delegated ? g.delegate : executor(s, g)).dryRun(c.id, c.payload, c.type === "simulateUncertainDispatch");
      break;
    }
    default:
      throw new Denied(403);
  }
  return s;
}
function access(current, ref) {
  const group = groupIndex(current.state, ref);
  const g = current.state.groups[group];
  requireThat(index(group, current.state.groups));
  const ids = new Set(g.ids);
  if (g.mode === "chief") ids.add(0);
  return [...ids].map((actor) =>
    worker(
      { workspace: current.workspace, version: current.version, actor, group },
      current,
    ).access(),
  );
}
function practiceDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function compareQuotes(sheet, revision, includeTotals = false, quantity = 50) {
  const cents = dollars => Math.round(dollars * 100);
  const quotes = {
    "North Mill": [cents(sheet.northMill), cents(sheet.shipping)],
    Ridge: [cents(sheet.ridge), cents(sheet.ridgeShipping)],
    Field: [cents(sheet.field), cents(sheet.fieldShipping)],
  };
  const result = { ...cheapest(quotes, quantity), quantity, revision };
  if (includeTotals) result.totals = Object.fromEntries(quoteTotals(quotes, quantity));
  return result;
}

function supplierDraft({ supplier, quantity, totalCents }) {
  const recipient = {
    "North Mill": "samples@northmill.example",
    Ridge: "orders@ridge.example",
    Field: "orders@field.example",
  }[supplier];
  return {
    title: "Contact " + supplier,
    payload: {
      kind: "contact", channel: "Email", recipient,
      content: "Can you confirm $" + (totalCents / 100).toFixed(2) +
        " delivered for " + quantity + " shirts?",
    },
  };
}

function quoteTotals(sheet, quantity) {
  return Object.entries(sheet).map(([name, [price, shipping]]) => [
    name, price * quantity + shipping,
  ]);
}

function cheapest(sheet, quantity) {
  const [supplier, totalCents] = quoteTotals(sheet, quantity)
    .sort((a, b) => a[1] - b[1])[0];
  return { supplier, totalCents };
}

module.exports = { command, worker, Denied, access, cheapest, upgradeDrafts };
