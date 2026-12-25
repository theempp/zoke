const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { Store } = require("../../app/store.cjs"), { Core } = require("../../app/core.cjs"), fake = require("../fake-provider.cjs");
const provider = require("../../app/provider.cjs");
const vault = { available: () => true, encrypt: (t) => "sealed:" + Buffer.from(t).toString("hex"), decrypt: (t) => Buffer.from(t.slice(7), "hex").toString() };
let server;
test.before(async () => { server = await fake(); process.env.ZOKE_PROVIDER_URL = server.url; });
test.after(() => server.close());
test.beforeEach(() => { Object.assign(server.mode, { next: "ok", delay: 0, text: null, compat: false }); server.seen.length = 0; });

function open(options = {}) {
  const dir = options.dir || fs.mkdtempSync(path.join(os.tmpdir(), "zoke-pick-")), store = new Store(dir);
  const core = new Core({ store, dir, vault, ...options });
  return { dir, store, core, snap: () => core.snapshot(), lib: () => core.snapshot().data, call: (m, a) => core.call(m, a), run: (id) => store.get("run", id) };
}
async function until(check, ms = 5000) { const end = Date.now() + ms; for (;;) { const v = check(); if (v) return v; assert.ok(Date.now() < end, "timed out"); await new Promise((r) => setTimeout(r, 10)); } }
const ask = (a, extra) => a.call("send", { prompt: "Write a tagline", project: a.lib().Projects[0].id, recipient: a.lib().Agents[0].id, ...extra });

test("each message stores its own model and effort, and the bot remembers the last choice", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  const first = ask(a, { model: "Sonnet", effort: "High" }); await until(() => a.run(first).stage === 2);
  assert.equal(a.run(first).model, "Sonnet"); assert.equal(a.run(first).effort, "High");
  assert.equal(a.snap().prefs.defaults[a.lib().Agents[0].id].model, "Sonnet");
  const sent = server.seen.find((x) => x.url.startsWith("/v1/messages"));
  assert.equal(sent.body.model, "claude-sonnet-5-6"); assert.equal(sent.body.output_config.effort, "high"); assert.equal(sent.body.thinking.budget_tokens, 16000);
  const second = ask(a); await until(() => a.run(second).stage === 2);
  assert.equal(a.run(second).model, "Sonnet"); assert.equal(a.run(second).effort, "High");
});

test("OpenAI reasoning models receive effort; other ChatGPT models hide it", async () => {
  const a = open(); await a.call("connect", { provider: "openai", key: "test-key" });
  a.call("openaiModel", { model: "o3-mini" });
  assert.equal(a.snap().models.find((m) => m.id === "ChatGPT").effort, true);
  const id = ask(a, { model: "ChatGPT", effort: "Low" }); await until(() => a.run(id).stage === 2);
  const sent = server.seen.find((x) => x.url.startsWith("/v1/responses"));
  assert.equal(sent.body.reasoning.effort, "low");
  a.call("openaiModel", { model: "gpt-test" });
  assert.equal(a.snap().models.find((m) => m.id === "ChatGPT").effort, false);
});

test("an OpenAI-compatible local endpoint lists models and runs without a key", async () => {
  server.mode.compat = true;
  const a = open();
  await a.call("connect", { provider: "compat", url: server.url });
  assert.ok(a.snap().providers.compatModels.includes("llama-local"));
  assert.equal(a.snap().models.find((m) => m.id === "llama-local").effort, false);
  const id = ask(a, { model: "llama-local", effort: "High" }); await until(() => a.run(id).stage === 2);
  const sent = server.seen.find((x) => x.url.startsWith("/v1/chat/completions"));
  assert.equal(sent.body.model, "llama-local"); assert.equal(sent.body.stream, true); assert.equal(sent.body.reasoning, undefined);
  assert.equal(a.run(id).output.includes("Draft reply") || a.run(id).output.length > 0, true);
});

test("local addresses must be https or loopback http", () => {
  assert.equal(provider.validCompatUrl("http://127.0.0.1:11434"), "http://127.0.0.1:11434");
  assert.equal(provider.validCompatUrl("https://models.example/v1"), "https://models.example/v1");
  assert.equal(provider.validCompatUrl("http://example.com"), null);
  assert.equal(provider.validCompatUrl("file:///tmp"), null);
});

test("chat messages store the model chosen for that message", async () => {
  const a = open(); await a.call("connect", { provider: "anthropic", key: "test-key" });
  const room = "agent:" + a.lib().Agents[0].id;
  a.call("message", { room, text: "Hello", model: "Opus", effort: "Low" });
  await until(() => (a.snap().rooms[room] || []).some((m) => m.author !== "you" && m.author !== "system"));
  const mine = a.snap().rooms[room].find((m) => m.author === "you");
  assert.equal(mine.model, "Opus"); assert.equal(mine.effort, "Low");
});
