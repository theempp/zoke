// SQLite stores UUID references. The legacy command and browser model uses
// positions within one version of one workspace. Convert at the store boundary.
const { randomUUID } = require("node:crypto");

function identify(state) {
  state.agentIds = state.agents.map(() => randomUUID());
  for (const group of state.groups) group.id = randomUUID();
  return state;
}

function check(ok) {
  if (!ok) throw Error("Invalid workspace identity reference");
}

// Keep this traversal symmetric so a reference cannot silently change meaning
// when a record moves. Never infer an old approver or leader from a name.
function references(state, agent, project, roomKey) {
  for (const g of state.groups) {
    g.ids = g.ids.map(agent);
    if (g.lead != null) g.lead = agent(g.lead);
    if (g.delegate != null) g.delegate = agent(g.delegate);
    if (g.assignment) g.assignment.assignee = agent(g.assignment.assignee);
    for (const r of [...(g.requests || []), ...(g.history || [])]) {
      if (r.receipt) r.receipt.actor = agent(r.receipt.actor);
    }
    for (const grant of [g.supplierTask, g.supplierGrant]) {
      if (!grant) continue;
      grant.actor = agent(grant.actor);
      grant.group = project(grant.group);
    }
  }
  const consent = state.rememberedSupplier;
  if (consent) {
    consent.actor = agent(consent.actor);
    consent.excludedGroups = consent.excludedGroups.map(project);
  }
  state.messages = Object.fromEntries(Object.entries(state.messages).map(([room, entries]) => {
    if (room === "t") return [room, entries];
    const kind = room[0];
    check(kind === "a" || kind === "g");
    const resolve = kind === "a" ? agent : project;
    return [kind + resolve(roomKey(room.slice(1))), entries];
  }));
}

function pack(state) {
  const stored = structuredClone(state);
  const { agentIds, colors, groups } = stored;
  const lookup = ids => i => {
    check(Number.isInteger(i) && i >= 0 && i < ids.length);
    return ids[i];
  };
  // The first task-only release omitted the group on Kite tasks.
  const kite = groups[0].supplierTask;
  if (kite && kite.duration === undefined && kite.group === undefined) kite.group = 0;
  references(stored, lookup(agentIds), lookup(groups.map(g => g.id)), Number);
  stored.roles = { chief: agentIds[0], researcher: agentIds[1], kite: groups[0].id };
  stored.agents = stored.agents.map((profile, i) => ({
    id: agentIds[i], profile, color: colors[i],
  }));
  delete stored.colors;
  delete stored.agentIds;
  return stored;
}

// Pin the built-in roles for legacy commands even if SQLite records are
// reordered. Unknown, duplicate and cross-kind references fail closed.
function unpack(stored) {
  const { roles } = stored;
  const seen = new Set();
  function pin(records, defaults) {
    const byId = new Map();
    for (const item of records) {
      check(typeof item.id === "string" && item.id.length > 0 && !seen.has(item.id));
      seen.add(item.id);
      byId.set(item.id, item);
    }
    const first = defaults.map(id => {
      const item = byId.get(id);
      check(byId.delete(id));
      return item;
    });
    return first.concat([...byId.values()]);
  }
  const agents = pin(stored.agents, [roles.chief, roles.researcher]);
  stored.groups = pin(stored.groups, [roles.kite]);
  delete stored.roles;
  function positions(records) {
    const slots = new Map(records.map((item, i) => [item.id, i]));
    return id => {
      check(slots.has(id));
      return slots.get(id);
    };
  }
  references(stored, positions(agents), positions(stored.groups), id => id);
  stored.agentIds = agents.map(a => a.id);
  stored.colors = agents.map(a => a.color);
  stored.agents = agents.map(a => a.profile);
  return stored;
}

function migrate(db) {
  db.exec("BEGIN IMMEDIATE");
  try {
    if (db.prepare("PRAGMA user_version").get().user_version === 1) {
      const update = db.prepare("UPDATE workspaces SET state=?,version=version+1 WHERE id=?");
      for (const row of db.prepare("SELECT id,state FROM workspaces").all()) {
        const stored = pack(identify(JSON.parse(row.state)));
        update.run(JSON.stringify(stored), row.id);
      }
      db.exec("PRAGMA user_version=2");
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

module.exports = { identify, pack, unpack, migrate };
