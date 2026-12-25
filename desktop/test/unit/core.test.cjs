const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { Store } = require("../../app/store.cjs"), { Core } = require("../../app/core.cjs"), clock = require("../../app/clock.cjs"), fake = require("../fake-provider.cjs");
const vault = { available: () => true, encrypt: (t) => "sealed:" + Buffer.from(t).toString("hex"), decrypt: (t) => Buffer.from(t.slice(7), "hex").toString() };
let server;
test.before(async () => { server = await fake(); process.env.ZOKE_PROVIDER_URL = server.url; });
test.after(() => server.close());
test.beforeEach(() => { Object.assign(server.mode, { next: "ok", delay: 0, text: null }); server.seen.length = 0; });

function open(options = {}) {
  const dir = options.dir || fs.mkdtempSync(path.join(os.tmpdir(), "zoke-core-")), notes = [];
  const store = new Store(dir), core = new Core({ store, dir, vault, notify: (n) => notes.push(n), ...options });
  const snap = () => core.snapshot(), lib = () => snap().data;
  return { dir, store, core, notes, snap, lib, call: (m, a) => core.call(m, a), run: (id) => store.get("run", id) };
}
async function until(check, ms = 5000) { const end = Date.now() + ms; for (;;) { const v = check(); if (v) return v; assert.ok(Date.now() < end, "timed out waiting: " + check); await new Promise((r) => setTimeout(r, 10)); } }
const ask = (a, extra) => a.call("send", { prompt: "Write a tagline", project: a.lib().Projects[0].id, recipient: a.lib().Agents[0].id, ...extra });

test("without a provider a run waits and says why", () => {
  const a = open(), r = a.run(ask(a));
  assert.equal(r.stage, 0); assert.match(r.wait, /Settings/); assert.equal(r.output, ""); assert.equal(server.seen.length, 0);
});
test("a bad key is refused and not stored", async () => {
  const a = open();
  await assert.rejects(a.call("connect", { provider: "anthropic", key: "wrong" }), /rejected/);
  assert.equal(a.snap().providers.anthropic, false);
});
test("run, approve, undo, request changes, revise", async () => {
  const a = open();
  const id = ask(a);
  await a.call("connect", { provider: "anthropic", key: "test-key" });
  await until(() => a.run(id).stage === 2);
  assert.equal(a.run(id).output, "Draft reply. First version.");
  const sent = server.seen.find((x) => x.url.startsWith("/v1/messages"));
  assert.equal(sent.body.model, "claude-opus-5-6"); assert.equal(sent.body.fallbacks, "default"); assert.match(sent.beta, /server-side-fallback/); assert.equal(sent.body.output_config.effort, "medium");
  assert.ok(!JSON.stringify(a.snap()).includes("test-key")); assert.ok(!JSON.stringify(a.store.export()).includes(Buffer.from("test-key").toString("hex")));
  a.call("approve", { id }); assert.equal(a.run(id).stage, 3);
  a.call("undo", { id }); assert.equal(a.run(id).stage, 2);
  a.call("requestChanges", { id, note: "Shorter" });
  await until(() => a.run(id).stage === 2);
  assert.match(a.run(id).output, /Revised as asked/);
  assert.deepEqual(a.snap().decisions.map((d) => d.decision), ["Changes requested", "Approval undone", "Approved"]);
  assert.equal(a.notes[0].title, "Ready for review");
});
test("text changed after submission can't be approved", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  const id = ask(a); await until(() => a.run(id).stage === 2);
  a.store.put("run", id, { ...a.run(id), output: "tampered" });
  assert.throws(() => a.call("approve", { id }), /changed after/); assert.equal(a.run(id).stage, 2);
});
test("pause keeps partial text; retry finishes; other failures are reported", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  server.mode.delay = 60; server.mode.text = "one two three four five six seven eight";
  let partial = ""; a.core.emit = (k, v) => { if (k === "text") partial += v.delta; };
  const id = ask(a); await until(() => partial.length > 6);
  a.call("pause", { id });
  assert.equal(a.run(id).paused, true); assert.ok(a.run(id).output.length > 0 && a.run(id).output.length < server.mode.text.length);
  server.mode.delay = 0; a.call("retry", { id }); await until(() => a.run(id).stage === 2); assert.equal(a.run(id).output, server.mode.text);
  for (const [mode, words] of [["cut", /reach|stopped|connection/i], ["limit", /limiting/], ["refusal", /declined/]]) {
    server.mode.next = mode; const bad = ask(a); await until(() => a.run(bad).error, 20000);
    assert.match(a.run(bad).error.message, words); assert.equal(a.run(bad).stage, 1);
  }
});
test("ChatGPT needs a chosen model, then runs", async () => {
  const a = open(); await a.call("connect", { provider: "openai", key: "test-key" });
  const id = ask(a, { model: "ChatGPT" }); assert.equal(a.run(id).stage, 0);
  assert.deepEqual(a.snap().providers.openaiModels, ["o3-mini", "gpt-test"]);
  a.call("openaiModel", { model: "gpt-test" }); await until(() => a.run(id).stage === 2);
  assert.equal(server.seen.at(-1).body.store, false);
});
test("agents outside a project's teams are refused, before anything is sent", () => {
  const a = open(), { Projects: [p], Teams: [t], Agents } = a.lib();
  a.call("saveItem", { kind: "Projects", item: { ...p, Teams: [t.id] } });
  assert.throws(() => ask(a, { recipient: Agents[3].id }), /isn't on this project's team/);
  assert.equal(a.snap().runs.length, 0); ask(a, { recipient: Agents[1].id });
});
test("projects stay isolated: one project's work and files never reach another", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  const file = path.join(a.dir, "secret-plan.txt"); fs.writeFileSync(file, "ALPHA-ONLY-CONTENT");
  const { added } = a.core.addFiles([file]), [p] = a.lib().Projects;
  a.call("saveItem", { kind: "Projects", item: { ...p, Resources: added } });
  const other = a.call("saveItem", { kind: "Projects", item: { name: "Beta", detail: "Separate" } });
  const first = ask(a, { prompt: "FIRST-PROJECT-ASK" }); await until(() => a.run(first).stage === 2);
  assert.match(JSON.stringify(server.seen.at(-1).body), /ALPHA-ONLY-CONTENT/);
  const second = ask(a, { project: other.id, prompt: "Beta ask" }); await until(() => a.run(second).stage === 2);
  assert.doesNotMatch(JSON.stringify(server.seen.at(-1).body), /ALPHA-ONLY|FIRST-PROJECT/);
});
test("library limits, unique names, deletes and history", async () => {
  const a = open(), [pip, luna] = a.lib().Agents;
  assert.throws(() => a.call("saveItem", { kind: "Agents", item: { name: " LUNA " } }), /already uses/);
  for (const name of ["E", "F", "G", "H"]) a.call("saveItem", { kind: "Agents", item: { name } });
  assert.throws(() => a.call("saveItem", { kind: "Agents", item: { name: "I" } }), /eight/);
  const id = ask(a, { recipient: luna.id }); a.call("deleteItem", { kind: "Agents", id: luna.id });
  assert.equal(a.run(id).names.owner, "Luna"); assert.ok(!a.lib().Teams[0].Agents.includes(luna.id));
  assert.throws(() => a.call("deleteItem", { kind: "Agents", id: pip.id }), /only member/);
  assert.throws(() => a.call("deleteItem", { kind: "Projects", id: a.lib().Projects[0].id }), /at least one/);
  assert.throws(() => a.call("constructor", {}), /Unknown/); assert.throws(() => a.call("seed", {}), /Unknown/);
});
test("files: unsupported, oversized and binary files are refused", () => {
  const a = open(), put = (n, b) => { const f = path.join(a.dir, n); fs.writeFileSync(f, b); return f; };
  const r = a.core.addFiles([put("a.exe", "x"), put("b.txt", Buffer.from([1, 0, 2])), put("c.txt", Buffer.alloc(10485761, 65)), put("d.md", "ok"), path.join(a.dir, "gone.txt")]);
  assert.equal(r.added.length, 1); assert.equal(r.problems.length, 4);
});
test("chat saves messages and replies through the project's lead", async () => {
  const a = open(), room = "project:" + a.lib().Projects[0].id;
  a.call("message", { room, text: "Hello" }); await until(() => a.snap().rooms[room].length === 2); assert.match(a.snap().rooms[room][1].text, /Settings/);
  await a.call("connect", { provider: "anthropic", key: "test-key" }); a.call("message", { room, text: "Hello again" });
  await until(() => a.snap().rooms[room].at(-1).author === a.lib().Agents[0].id);
  assert.throws(() => a.call("message", { room: "project:nope", text: "x" }), /no longer exists/);
});
test("schedule: automatic, reminder, repeat, missed while closed, cancel", async () => {
  let now = clock.instant("2026-12-24", "08:00", "Europe/London");
  const a = open({ now: () => now }), base = { prompt: "Daily summary", project: a.lib().Projects[0].id, recipient: a.lib().Agents[0].id, day: "2026-12-24", time: "09:00", zone: "Europe/London" };
  const auto = a.call("saveSchedule", { entry: { ...base, auto: true, repeat: "Daily" } }), remind = a.call("saveSchedule", { entry: base }), gone = a.call("saveSchedule", { entry: { ...base, auto: true } });
  a.call("cancelSchedule", { id: gone });
  assert.throws(() => a.call("saveSchedule", { entry: { ...base, time: "07:00" } }), /future/);
  a.core.tick(); assert.equal(a.snap().runs.length, 0);
  now += 3600e3 + 1000; a.core.tick(); a.core.tick();
  assert.equal(a.snap().runs.length, 1); assert.equal(a.store.get("schedule", auto).day, "2026-12-25"); assert.equal(a.store.get("schedule", remind).status, "Done"); assert.equal(a.store.get("schedule", gone).status, "Cancelled");
  a.store.close(); now += 3 * 864e5;
  const b = open({ dir: a.dir, now: () => now }), e = b.store.get("schedule", auto);
  assert.equal(b.snap().runs.length, 1); assert.equal(e.last.result, "Missed"); assert.equal(e.day, "2026-12-28"); assert.equal(e.status, "Planned");
  assert.ok(b.call("runSchedule", { id: auto }));
});
test("09:00 stays 09:00 when the clocks change", () => {
  const h = (d) => new Date(clock.instant(d, "09:00", "Europe/London")).getUTCHours();
  assert.equal(h("2026-03-28"), 9); assert.equal(h("2026-03-29"), 8); assert.equal(h("2026-10-25"), 9);
  assert.equal(new Date(clock.instant("2026-07-01", "09:00", "America/New_York")).toISOString(), "2026-07-01T13:00:00.000Z");
});
test("a restart keeps everything and marks unfinished work as paused", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  a.call("prefs", { change: { model: "Sonnet", drafts: { x: "half a thought" } } }); server.mode.delay = 80; server.mode.text = "a b c d e f g h";
  const id = ask(a); await until(() => a.core.live.get(id)?.text.length > 2); a.core.stop(); a.store.close();
  const b = open({ dir: a.dir });
  assert.equal(b.run(id).paused, true); assert.match(b.run(id).note, /closed/); assert.equal(b.snap().prefs.model, "Sonnet"); assert.equal(b.snap().prefs.drafts.x, "half a thought");
});
test("team chat works before a coordinator is chosen, and messages sent mid-reply are answered", async () => {
  const a = open();
  await a.call("connect", { provider: "anthropic", key: "test-key" });
  Object.assign(server.mode, { delay: 30, text: "One moment please." });
  a.call("message", { room: "all", text: "First" });
  await until(() => server.seen.some((x) => x.url.startsWith("/v1/messages")));
  a.call("message", { room: "all", text: "Second" });
  const replies = () => (a.snap().rooms.all || []).filter((m) => m.author !== "you");
  await until(() => replies().length === 2);
  assert.ok(replies().every((m) => m.text === "One moment please."), JSON.stringify(replies()));
});
