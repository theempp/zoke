// Runs the Zoki policy engine in-process. Agent and project IDs in the library are Zoki's own IDs.
// policy.cjs is used unmodified; the three desktop commands below are added around it.
const { randomUUID } = require("node:crypto");
const { command, worker, Denied, upgradeDrafts } = require("./zoki/policy.cjs");
const { pack, unpack } = require("./zoki/identities.cjs");
const LIMIT = 1024 * 1024;
const need = (ok, status = 403) => { if (!ok) throw new Denied(status); };
const line = (v, fallback) => (String(v || "").replace(/\s+/g, " ").trim() || fallback).slice(0, 90);
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

class Zoki {
  constructor(store) { this.store = store; }
  row() { return this.store.db.prepare("SELECT id,version,state FROM workspaces LIMIT 1").get(); }
  current() {
    const row = this.row();
    return { workspace: row.id, version: row.version, state: upgradeDrafts(unpack(JSON.parse(row.state))) };
  }
  // agents[0] and agents[1] hold Zoki's fixed chief and researcher slots.
  seed(agents, project, lead) {
    const state = {
      agents: agents.map((a) => [line(a.name), line(a.detail, "Agent"), line(a.detail, "Agent"), false]),
      agentIds: agents.map((a) => a.id), colors: agents.map((a) => a.portrait % 5),
      groups: [{ id: project.id, name: line(project.name), job: line(project.detail, project.name), ids: agents.map((_, i) => i), saved: true, project: true,
        mode: lead === agents[0].id ? "chief" : "leader", lead: lead === agents[0].id ? null : agents.findIndex((a) => a.id === lead) }],
      messages: {}, price: null, approved: false, revision: 1, notes: [], reminder: true, memory: false,
    };
    this.store.db.prepare("INSERT INTO workspaces(id,name,version,state) VALUES(?,?,1,?)").run(randomUUID(), "Desktop", JSON.stringify(pack(state)));
  }
  run(input) {
    return this.store.tx(() => {
      const current = this.current();
      current.leadershipReview = this.review;
      const result = Object.hasOwn(extra, input.type) ? extra[input.type](current, input) : command(current, input);
      if (input.type === "reviewLeadership") return (this.review = { confirmation: randomUUID(), version: current.version, ...result });
      const data = JSON.stringify(pack(result));
      need(Buffer.byteLength(data) <= LIMIT, 413);
      const done = this.store.db.prepare("UPDATE workspaces SET state=?,version=version+1 WHERE id=? AND version=?").run(data, current.workspace, current.version);
      need(done.changes, 409);
      this.review = null;
      return result;
    });
  }
  // Throws Denied unless this agent currently belongs to this project.
  authorize(project, agent) {
    const current = this.current();
    return worker({ workspace: current.workspace, version: current.version, group: project, actor: agent }, current).access();
  }
  agent(item) {
    const s = this.current().state, slot = item.id ? s.agentIds.indexOf(item.id) : s.agents.length;
    const role = slot === 0 ? s.agents[0][1] : line(item.detail, "Agent");
    const next = this.run({ type: "profile", agent: slot, name: line(item.name), role, task: line(item.detail, "Agent"), source: false, color: item.portrait % 5 });
    return next.agentIds[slot];
  }
  // Makes one project's members and leader match the library.
  project(item, members, lead) {
    const s = this.current().state, at = (id) => { const i = s.agentIds.indexOf(id); need(i >= 0); return i; };
    const ids = [...new Set([...members, lead])], mode = at(lead) === 0 ? "chief" : "leader", slot = mode === "chief" ? null : lead;
    const about = { name: line(item.name), job: line(item.detail, item.name) };
    if (!item.id) return this.run({ type: "group", ids, ...about, mode, lead: slot, saved: true, project: true }).groups.at(-1).id;
    const g = s.groups.find((x) => x.id === item.id);
    need(g);
    const now = g.mode === "chief" ? 0 : g.lead;
    const current = g.ids.map((i) => s.agentIds[i]);
    if (now !== at(lead)) {
      this.run({ type: "projectMembers", group: item.id, ids: [...new Set([...current, lead])], ...about });
      const { confirmation } = this.run({ type: "reviewLeadership", group: item.id, mode, lead: slot });
      this.run({ type: "coordinate", group: item.id, mode, lead: slot, confirmation });
      this.run({ type: "projectMembers", group: item.id, ids, ...about });
    } else if (!same(current, ids) || g.name !== about.name || g.job !== about.job) this.run({ type: "projectMembers", group: item.id, ids, ...about });
    return item.id;
  }
  submit(project, agent, payload) {
    const g = this.run({ type: "submitDraft", group: project, actor: agent, payload }).groups.find((x) => x.id === project);
    return g.requests.at(-1).id;
  }
  request(project, id) { return this.current().state.groups.find((g) => g.id === project)?.requests?.find((r) => r.id === id); }
  approve(project, id, sha256) {
    const s = this.current().state, g = s.groups.find((x) => x.id === project), r = this.request(project, id);
    need(r, 409);
    need(r.payload.sha256 === sha256, 409);
    this.run({ type: "decide", group: project, id, decision: "Approved", actorId: s.agentIds[g.mode === "chief" ? 0 : g.lead] });
  }
  decline(project, id) { this.run({ type: "decide", group: project, id, decision: "Declined" }); }
  revoke(project, id) { if (this.request(project, id)?.status === "Approved") this.run({ type: "revoke", group: project, id }); }
}

const extra = {
  projectMembers(current, { group, ids, name, job }) {
    const s = current.state, g = s.groups.find((x) => x.id === group);
    need(g?.project && ids.length);
    g.ids = ids.map((id) => { const i = s.agentIds.indexOf(id); need(i >= 0); return i; });
    Object.assign(g, { name, job });
    return s;
  },
  // A draft is bound to one run and the exact text that was reviewed.
  submitDraft(current, { group, actor, payload }) {
    const s = current.state, g = s.groups.find((x) => x.id === group);
    need(g?.project);
    worker({ workspace: current.workspace, version: current.version, group, actor }, current);
    need(typeof payload.runId === "string" && /^[0-9a-f]{64}$/.test(payload.sha256), 400);
    const lead = g.mode === "chief" ? 0 : g.lead, id = randomUUID();
    const open = (g.requests || []).filter((r) => r.payload.runId === payload.runId);
    for (const r of open) if (["Pending", "Approved"].includes(r.status)) r.status = "Stale";
    // Receipts live in the events table, so only recent requests stay in the workspace record.
    g.requests = [...(g.requests || []).filter((r) => r.status === "Pending" || r.status === "Approved").slice(-60), {
      id, title: line(payload.title, "Draft"), payload: { kind: "draft", runId: payload.runId, sha256: payload.sha256 },
      leader: s.agents[lead][0], leaderId: s.agentIds[lead], draftId: "draft-" + payload.runId, revision: open.length + 1, quoteRevision: s.revision, status: "Pending",
    }];
    return s;
  },
};
module.exports = { Zoki, Denied };
