// Model providers. Nothing here runs until the person saves a key or a local endpoint in Settings.
const { default: Anthropic } = require("@anthropic-ai/sdk");
const local = /^http:\/\/127\.0\.0\.1:\d+$/;
// Tests point both providers at a fake server on this computer. Any other address is ignored.
const override = () => (local.test(process.env.ZOKE_PROVIDER_URL || "") ? process.env.ZOKE_PROVIDER_URL : null);
const claude = { Claude: "claude-opus-5-6", Opus: "claude-opus-5-6", Sonnet: "claude-sonnet-5-6" };
const BUILTIN = ["Auto", "Claude", "ChatGPT", "Sonnet", "Opus"];
const THINKING = { Low: 1024, Medium: 4096, High: 16000 };

class ProviderError extends Error { constructor(message, code) { super(message); this.code = code; } }
function explain(status, name) {
  return status === 401 || status === 403 ? new ProviderError(`${name} rejected the saved key. Update it in Settings.`, "auth")
    : status === 404 ? new ProviderError(`${name} doesn't offer this model to your account.`, "model")
    : status === 429 ? new ProviderError(`${name} is limiting requests or the account is out of credit. Try again shortly.`, "limit")
    : status >= 500 ? new ProviderError(`${name} is having trouble. Try again shortly.`, "server")
    : status ? new ProviderError(`${name} couldn't accept this request (${status}).`, "request")
    : new ProviderError(`Can't reach ${name}. Check your connection.`, "offline");
}

function effortName(effort) {
  const value = String(effort || "Medium").toLowerCase();
  return ["low", "medium", "high"].includes(value) ? value : "medium";
}
function thinkingBudget(effort) { return THINKING[effort] || THINKING.Medium; }
function reasoningModel(id) { return /^(o\d|gpt-5|chatgpt-5)/i.test(String(id || "")); }

// Accept https anywhere, and http only on this computer, so a saved URL can't send keys to a random host over plain HTTP.
function validCompatUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    if (url.username || url.password || url.search || url.hash) return null;
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const loopback = host === "127.0.0.1" || host === "localhost" || host === "::1";
    if (url.protocol === "https:" || (url.protocol === "http:" && loopback)) return url.href.replace(/\/+$/, "");
  } catch {}
  return null;
}

function compatBase(setup) { return validCompatUrl(setup?.compatUrl); }
function catalog(setup = {}) {
  const localModels = (setup.compatModels || []).map((id) => ({ id, label: id, effort: false, group: "Local" }));
  return [
    { id: "Auto", label: "Auto", effort: true, group: "Built-in" },
    { id: "Claude", label: "Claude", effort: true, group: "Built-in" },
    { id: "ChatGPT", label: "ChatGPT", effort: reasoningModel(setup.openaiModel), group: "Built-in" },
    { id: "Sonnet", label: "Sonnet", effort: true, group: "Built-in" },
    { id: "Opus", label: "Opus", effort: true, group: "Built-in" },
    ...localModels,
  ];
}
function knownModel(model, setup = {}) {
  return BUILTIN.includes(model) || (setup.compatModels || []).includes(model) ? model : "Auto";
}
function supportsEffort(model, setup = {}) {
  const id = knownModel(model, setup);
  if ((setup.compatModels || []).includes(id)) return false;
  if (id === "ChatGPT") return reasoningModel(setup.openaiModel);
  if (id === "Auto") {
    if (setup.anthropic) return true;
    if (setup.openai && setup.openaiModel) return reasoningModel(setup.openaiModel);
    return false;
  }
  return true;
}

// Picks who serves a run. Returns null when no matching provider is set up.
function route(model, setup) {
  const chosen = knownModel(model, setup);
  if ((setup.compatModels || []).includes(chosen) && compatBase(setup)) return { provider: "compat", name: "Local", model: chosen, base: compatBase(setup) };
  const wantsClaude = chosen !== "ChatGPT" && !(setup.compatModels || []).includes(chosen);
  const wantsOpenAI = chosen === "Auto" || chosen === "ChatGPT";
  if (wantsClaude && chosen !== "Auto" && setup.anthropic) return { provider: "anthropic", name: "Claude", model: claude[chosen] || claude.Claude };
  if (chosen === "Auto" && setup.anthropic) return { provider: "anthropic", name: "Claude", model: claude.Claude };
  if (wantsOpenAI && setup.openai && setup.openaiModel) return { provider: "openai", name: "ChatGPT", model: setup.openaiModel };
  if (chosen === "Auto" && compatBase(setup) && setup.compatModels?.[0]) return { provider: "compat", name: "Local", model: setup.compatModels[0], base: compatBase(setup) };
  return null;
}

async function anthropic({ key, model, effort, system, messages, signal, onText }) {
  const client = new Anthropic({ apiKey: key, authToken: null, ...(override() && { baseURL: override() }) });
  try {
    const stream = client.beta.messages.stream({
      model, max_tokens: 64000, system, messages,
      output_config: { effort: effortName(effort) },
      thinking: { type: "enabled", budget_tokens: thinkingBudget(effort) },
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    }, { signal });
    stream.on("text", (delta) => onText(delta));
    const done = await stream.finalMessage();
    if (done.stop_reason === "refusal") throw new ProviderError("Claude declined this request. Rephrase it and try again.", "refusal");
    return { text: done.content.filter((b) => b.type === "text").map((b) => b.text).join(""), model: done.model, stopped: done.stop_reason,
      usage: { input: done.usage.input_tokens, output: done.usage.output_tokens } };
  } catch (error) {
    if (signal.aborted || error instanceof ProviderError) throw error;
    if (error instanceof Anthropic.APIConnectionError) throw explain(0, "Claude");
    if (error instanceof Anthropic.APIError) throw explain(error.status, "Claude");
    throw error;
  }
}

const openaiHeaders = (key) => ({ ...(key ? { Authorization: "Bearer " + key } : {}), "Content-Type": "application/json" });
const openaiURL = (route) => (override() || "https://api.openai.com") + "/v1/" + route;
async function openai({ key, model, effort, system, messages, signal, onText }) {
  const input = messages.map((m) => ({ role: m.role, content: typeof m.content === "string" ? m.content : m.content.map((b) =>
    b.type === "image" ? { type: "input_image", image_url: `data:${b.source.media_type};base64,${b.source.data}` }
    : b.type === "document" ? { type: "input_file", filename: b.title || "file.pdf", file_data: `data:${b.source.media_type};base64,${b.source.data}` }
    : { type: "input_text", text: b.text }) }));
  const body = { model, instructions: system, input, stream: true, store: false };
  if (reasoningModel(model)) body.reasoning = { effort: effortName(effort) };
  let res;
  try { res = await fetch(openaiURL("responses"), { method: "POST", headers: openaiHeaders(key), signal, body: JSON.stringify(body) }); }
  catch (error) { if (signal.aborted) throw error; throw explain(0, "ChatGPT"); }
  if (!res.ok) throw explain(res.status, "ChatGPT");
  let buffer = "", text = "", final;
  const decoder = new TextDecoder();
  try {
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      let end;
      while ((end = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const data = buffer.slice(0, end).split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
        buffer = buffer.slice(end).replace(/^\r?\n\r?\n/, "");
        if (!data || data === "[DONE]") continue;
        const e = JSON.parse(data);
        if (e.type === "response.output_text.delta") { text += e.delta; onText(e.delta); }
        if (e.type === "response.refusal.delta") throw new ProviderError("ChatGPT declined this request. Rephrase it and try again.", "refusal");
        if (e.type === "response.failed" || e.type === "error") throw new ProviderError("ChatGPT stopped before finishing. Try again.", "server");
        if (e.type === "response.completed" || e.type === "response.incomplete") final = e.response;
      }
    }
  } catch (error) { if (signal.aborted || error instanceof ProviderError) throw error; throw explain(0, "ChatGPT"); }
  if (!final) throw new ProviderError("ChatGPT stopped before finishing. Try again.", "server");
  return { text, model: final.model || model, stopped: final.status === "incomplete" ? "max_tokens" : "end_turn",
    usage: { input: final.usage?.input_tokens || 0, output: final.usage?.output_tokens || 0 } };
}

function chatMessages(system, messages) {
  const out = [{ role: "system", content: system }];
  for (const m of messages) {
    if (typeof m.content === "string") { out.push({ role: m.role, content: m.content }); continue; }
    const text = m.content.map((b) => b.type === "text" ? b.text : b.type === "image" ? "[image]" : b.type === "document" ? `[file ${b.title || "document"}]` : "").filter(Boolean).join("\n");
    out.push({ role: m.role, content: text });
  }
  return out;
}
async function compat({ key, model, system, messages, signal, onText, base }) {
  const root = validCompatUrl(base);
  if (!root) throw new ProviderError("The local model address isn't valid. Update it in Settings.", "request");
  let res;
  try {
    res = await fetch(root + "/v1/chat/completions", { method: "POST", headers: openaiHeaders(key), signal,
      body: JSON.stringify({ model, messages: chatMessages(system, messages), stream: true }) });
  } catch (error) { if (signal.aborted) throw error; throw explain(0, "Local model"); }
  if (!res.ok) throw explain(res.status, "Local model");
  let buffer = "", text = "", usage = { input: 0, output: 0 }, stopped = "end_turn";
  const decoder = new TextDecoder();
  try {
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      let end;
      while ((end = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const data = buffer.slice(0, end).split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
        buffer = buffer.slice(end).replace(/^\r?\n\r?\n/, "");
        if (!data || data === "[DONE]") continue;
        const e = JSON.parse(data);
        const delta = e.choices?.[0]?.delta?.content;
        if (delta) { text += delta; onText(delta); }
        if (e.choices?.[0]?.finish_reason === "length") stopped = "max_tokens";
        if (e.usage) usage = { input: e.usage.prompt_tokens || 0, output: e.usage.completion_tokens || 0 };
      }
    }
  } catch (error) { if (signal.aborted || error instanceof ProviderError) throw error; throw explain(0, "Local model"); }
  return { text, model, stopped, usage };
}

async function listCompat(url, key) {
  const root = validCompatUrl(url);
  if (!root) throw new ProviderError("Enter a local or OpenAI-compatible address, such as http://127.0.0.1:11434.", "request");
  let res;
  try { res = await fetch(root + "/v1/models", { headers: openaiHeaders(key), signal: AbortSignal.timeout(15000) }); }
  catch { throw explain(0, "Local model"); }
  if (!res.ok) throw explain(res.status, "Local model");
  const data = (await res.json()).data || [];
  return data.map((m) => m.id).filter((id) => typeof id === "string" && id && !/audio|realtime|image|transcribe|tts|search|embedding|whisper/.test(id)).sort();
}

// Free check of a key. Also returns the models the account can choose from.
async function check(provider, key) {
  if (provider === "anthropic") {
    try {
      const page = await new Anthropic({ apiKey: key, authToken: null, maxRetries: 0, ...(override() && { baseURL: override() }) }).models.list();
      return page.data.map((m) => m.id);
    } catch (error) { throw explain(error.status, "Claude"); }
  }
  let res;
  try { res = await fetch(openaiURL("models"), { headers: openaiHeaders(key), signal: AbortSignal.timeout(15000) }); } catch { throw explain(0, "ChatGPT"); }
  if (!res.ok) throw explain(res.status, "ChatGPT");
  return (await res.json()).data.map((m) => m.id).filter((id) => /^(gpt|o\d|chatgpt)/.test(id) && !/audio|realtime|image|transcribe|tts|search|embedding/.test(id)).sort().reverse();
}

const runners = { anthropic, openai, compat };
module.exports = { route, check, catalog, knownModel, supportsEffort, validCompatUrl, listCompat, effortName, thinkingBudget,
  stream: (provider, options) => runners[provider](options), ProviderError, BUILTIN };
