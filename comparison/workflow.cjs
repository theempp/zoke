// This adapter is installed only on a disposable comparison server.
const { command, worker, Denied } = require("../policy.cjs");
const sample = require("../preview/sample.js");
const fixture = require("./fixture.json");
const { isDeepStrictEqual } = require("node:util");
const check = (ok, status = 403) => {
  if (!ok) throw new Denied(status);
};

function seed(workspace) {
  const state = sample();
  state.groups.push({
    ...structuredClone(state.groups[0]),
    name: "Autumn launch",
    project: true,
  });
  for (const g of state.groups) {
    g.mode = "collaborative";
    g.lead = null;
    g.study = { task: 1, active: true, agent: 1, stage: "ready" };
  }
  state.drive = {
    file: workspace + "/suppliers",
    connected: true,
    selected: true,
    grants: [],
  };
  return state;
}

function authorized(current, group, actor, file) {
  const { state: s, workspace } = current;
  const drive = s.drive,
    job = s.groups[group]?.study;
  return !!(
    job?.active &&
    job.agent === actor &&
    drive.connected &&
    drive.selected &&
    file === workspace + "/suppliers" &&
    file === drive.file &&
    drive.grants.some(
      (g) =>
        g.actor === actor &&
        g.file === file &&
        (g.duration === "remember" ||
          (g.group === group &&
            (g.duration === "project" || g.task === job.task))),
    )
  );
}

function requireAccess(current, scope, file) {
  current.requireFresh?.();
  worker(scope, current); // workspace, revision and membership
  check(authorized(current, scope.group, scope.actor, file));
}
function read(current, scope, file) {
  requireAccess(current, scope, file);
  const sheet = structuredClone(fixture.supplierSheet);
  if (current.state.groups[scope.group].study.revised)
    sheet["North Mill"][1] = fixture.revisionShippingCents;
  return {
    sheet,
    quote: fixture.quote,
    budget: fixture.budget,
    instruction: fixture.instruction,
  };
}

// Only a fixed team message crosses the specialist boundary. No file text,
// arbitrary model output or private calculations are accepted.
function publish(current, scope, text) {
  requireAccess(current, scope, current.state.drive.file);
  const g = current.state.groups[scope.group];
  check(text === (g.study.revised ? fixture.recommendation : fixture.blocker));
  (current.state.messages["g" + scope.group] ??= []).push({
    text,
    reply: true,
  });
  g.study.milestone = text;
  g.study.notification = text;
}
function compare(file) {
  const offers = Object.entries(file.sheet);
  if (offers.some(([, [, shipping]]) => shipping === null))
    return { text: fixture.blocker };
  const [supplier, totalCents] = offers
    .map(([name, [price, shipping]]) => [
      name,
      price * fixture.quantity + shipping,
    ])
    .sort((a, b) => a[1] - b[1])[0];
  return {
    supplier,
    totalCents,
    text: file.quote > file.budget ? fixture.recommendation : null,
  };
}

function create(adapter, now = () => fixture.time, observe = () => {}) {
  async function execute(current, c) {
    const { state: s, workspace, version } = current;
    let ordinal = 0;
    current.newId = () => workspace + "-" + version + "-" + ++ordinal;
    current.now = now;
    const d = s.drive,
      group = c.group,
      g = s.groups[group],
      j = g?.study;
    const exact = (...keys) => {
      check(
        isDeepStrictEqual(
          Object.keys(c).sort(),
          ["type", "group", ...keys].sort(),
        ),
        400,
      );
      check(Number.isInteger(group) && j);
    };
    const scope = { workspace, version, group, actor: j?.agent };
    switch (c.type) {
      case "grant":
        exact("file", "duration");
        check(
          j.active &&
            d.connected &&
            d.selected &&
            c.file === d.file &&
            ["task", "project", "remember"].includes(c.duration),
        );
        worker(scope, current);
        d.grants = d.grants.filter(
          (a) =>
            a.actor !== j.agent ||
            (a.group !== group &&
              a.duration !== "remember" &&
              c.duration !== "remember"),
        );
        d.grants.push({
          actor: j.agent,
          group,
          task: j.task,
          file: c.file,
          duration: c.duration,
        });
        break;
      case "withdraw":
      case "remove":
      case "disconnect":
        exact();
        if (c.type === "remove") d.selected = false;
        if (c.type === "disconnect") d.connected = false;
        d.grants = d.grants.filter(
          (a) => c.type === "withdraw" && a.actor !== j.agent,
        );
        for (const team of s.groups) {
          if (!team.study) continue;
          delete team.study.checkpoint;
          if (team.study.active) team.study.stage = "ready";
          delete team.study.revised;
          for (const r of team.requests || [])
            if (["Pending", "Approved"].includes(r.status)) r.status = "Stale";
        }
        break;
      case "finish":
      case "cancel":
        exact();
        check(j.active);
        j.active = false;
        j.stage = c.type;
        delete j.checkpoint;
        for (const r of g.requests || [])
          if (["Pending", "Approved"].includes(r.status)) r.status = "Stale";
        break;
      case "nextTask":
        exact();
        check(!j.active);
        if (g.requests) (g.history ??= []).push(...g.requests);
        delete g.requests;
        delete g.delegate;
        delete g.assignment;
        g.study = {
          task: j.task + 1,
          agent: j.agent,
          active: true,
          stage: "ready",
        };
        break;
      case "reviseSheet":
        exact();
        check(j.stage === "paused");
        requireAccess(current, scope, d.file);
        j.revised = true;
        break;
      case "research": {
        exact();
        check(
          j.active &&
            (j.stage === "ready" || (j.stage === "paused" && j.revised)),
        );
        requireAccess(current, scope, d.file);
        let delegated = false;
        const delegate = () => {
          check(!delegated);
          delegated = true;
          const answer = compare(read(current, scope, d.file));
          observe("read", { group, task: j.task, actor: j.agent });
          return answer;
        };
        const result = await adapter({
          delegate,
          checkpoint: j.checkpoint,
          observe,
        });
        check(delegated);
        publish(current, scope, result.text);
        if (!j.revised) {
          check(result.checkpoint === "shipping");
          j.stage = "paused";
          j.checkpoint = result.checkpoint;
        } else {
          check(
            result.supplier === fixture.expected.supplier &&
              result.totalCents === fixture.expected.totalCents,
          );
          observe("comparison", {
            quantity: fixture.quantity,
            shippingCents: fixture.revisionShippingCents,
            supplier: result.supplier,
            totalCents: result.totalCents,
          });
          delete j.checkpoint;
          j.stage = "review";
        }
        break;
      }
      case "editRecipient": {
        exact("recipient");
        requireAccess(current, scope, d.file);
        const old = g.requests?.find((r) => r.payload.kind === "contact");
        check(
          old &&
            ["Approved", "Pending"].includes(old.status) &&
            c.recipient === fixture.recipient &&
            old.payload.recipient !== c.recipient,
        );
        const leader = g.mode === "chief" ? 0 : g.lead;
        check(leader !== null);
        (g.history ??= []).push({ ...old, status: "Stale" });
        g.requests[g.requests.indexOf(old)] = {
          id: current.newId(),
          title: old.title,
          leader: s.agents[leader][0],
          revision: s.revision,
          status: "Pending",
          payload: { ...old.payload, recipient: c.recipient },
        };
        break;
      }
      case "reset":
        command(current, c);
        return seed(workspace);
      case "rehearse":
      case "dryRun":
        check(j?.stage === "review");
        requireAccess(current, scope, d.file);
        return command(current, c);
      default:
        return command(current, c);
    }
    return s;
  }
  return { seed, execute };
}
module.exports = { seed, read, publish, create, authorized };
