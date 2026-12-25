const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { Store } = require("../../app/store.cjs"), { Core } = require("../../app/core.cjs"), fake = require("../fake-provider.cjs");
const packages = require("../../app/skills.cjs");
const vault = { available: () => true, encrypt: (t) => "sealed:" + Buffer.from(t).toString("hex"), decrypt: (t) => Buffer.from(t.slice(7), "hex").toString() };
let server;
test.before(async () => { server = await fake(); process.env.ZOKE_PROVIDER_URL = server.url; });
test.after(() => server.close());
test.beforeEach(() => { Object.assign(server.mode, { next: "ok", delay: 0, text: null }); server.seen.length = 0; });

function skillDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zoke-skills-"));
  fs.mkdirSync(path.join(dir, "brief-writer"));
  fs.writeFileSync(path.join(dir, "brief-writer", "SKILL.md"), "---\nname: Brief writer\ndescription: Write a short brief.\n---\nAlways start with the goal.\n");
  fs.writeFileSync(path.join(dir, "brief-writer", "notes.md"), "Keep it under a page.");
  return dir;
}
function open(options = {}) {
  const dir = options.dir || fs.mkdtempSync(path.join(os.tmpdir(), "zoke-skill-core-")), store = new Store(dir);
  const core = new Core({ store, dir, vault, skillsDir: options.skillsDir || skillDir(), ...options });
  return { dir, store, core, snap: () => core.snapshot(), lib: () => core.snapshot().data, call: (m, a) => core.call(m, a), run: (id) => store.get("run", id) };
}
async function until(check, ms = 5000) { const end = Date.now() + ms; for (;;) { const v = check(); if (v) return v; assert.ok(Date.now() < end, "timed out"); await new Promise((r) => setTimeout(r, 10)); } }

test("SKILL.md packages load with frontmatter, body and helper files", () => {
  const loaded = packages.loadDir(skillDir());
  assert.equal(loaded[0].name, "Brief writer"); assert.match(loaded[0].body, /Always start with the goal/); assert.ok(loaded[0].files.includes("notes.md"));
});

test("imported workspace skills are present and generic", () => {
  const root = path.join(__dirname, "..", "..", "..", "skills");
  const loaded = packages.loadDir(root);
  for (const name of ["frontend-design", "impeccable", "unslop", "ui-ux-pro-max", "awwwards", "playwright-browser-qa", "concise-handoff-report", "skill-loop"]) {
    assert.ok(loaded.some((s) => s.package === name), name);
  }
  const blob = loaded.map((s) => s.body + s.detail).join("\n");
  assert.doesNotMatch(blob, /AIZO|leadsandbots|Webster|Desney|shared-private-skills|offer revision/i);
});

test("skills attach globally, per team and per agent, and the prompt includes the package body", async () => {
  const skillsDir = skillDir(), a = open({ skillsDir });
  await a.call("connect", { provider: "anthropic", key: "test-key" });
  const skill = a.lib().Skills.find((s) => s.package === "brief-writer");
  assert.ok(skill?.packaged);
  const agent = a.lib().Agents[0], team = a.lib().Teams[0];
  a.call("globalSkill", { id: skill.id, on: true });
  let id = a.call("send", { prompt: "Need a brief", project: a.lib().Projects[0].id, recipient: agent.id });
  await until(() => a.run(id).stage === 2);
  assert.ok(a.run(id).skills.includes(skill.id));
  assert.match(JSON.stringify(server.seen.at(-1).body), /Always start with the goal/);
  a.call("globalSkill", { id: skill.id, on: false });
  a.call("saveItem", { kind: "Agents", item: { ...agent, Skills: [...agent.Skills, skill.id] } });
  id = a.call("send", { prompt: "Agent skill", project: a.lib().Projects[0].id, recipient: agent.id });
  await until(() => a.run(id).stage === 2);
  assert.ok(a.run(id).skills.includes(skill.id));
  a.call("saveItem", { kind: "Agents", item: { ...a.lib().Agents.find((x) => x.id === agent.id), Skills: agent.Skills } });
  a.call("saveItem", { kind: "Teams", item: { ...team, Skills: [skill.id] } });
  id = a.call("send", { prompt: "Team skill", project: a.lib().Projects[0].id, recipient: team.id });
  await until(() => a.run(id).stage === 2);
  assert.ok(a.run(id).skills.includes(skill.id));
  assert.throws(() => a.call("deleteItem", { kind: "Skills", id: skill.id }), /Packaged skills/);
});
