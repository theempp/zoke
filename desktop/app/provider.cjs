// Model providers. Nothing here runs until the person saves a key in Settings.
const { default: Anthropic } = require("@anthropic-ai/sdk");
const local = /^http:\/\/127\.0\.0\.1:\d+$/;
// Tests point both providers at a fake server on this computer. Any other address is ignored.
const override = () => (local.test(process.env.ZOKE_PROVIDER_URL || "") ? process.env.ZOKE_PROVIDER_URL : null);
const claude = { Claude: "claude-opus-5-6", Opus: "claude-opus-5-6", Sonnet: "claude-sonnet-5-6" };

class ProviderError extends Error { constructor(message, code) { super(message); this.code = code; } }
function explain(status, name) {
  return status === 401 || status === 403 ? new ProviderError(`${name} rejected the saved key. Update it in Settings.`, "auth")
    : status === 404 ? new ProviderError(`${name} doesn't offer this model to your account.`, "model")
    : status === 429 ? new ProviderError(`${name} is limiting requests or the account is out of credit. Try again shortly.`, "limit")
    : status >= 500 ? new ProviderError(`${name} is having trouble. Try again shortly.`, "server")
    : status ? new ProviderError(`${name} couldn't accept this request (${status}).`, "request")
    : new ProviderError(`Can't reach ${name}. Check your connection.`, "offline");
}

// Picks who serves a run. Returns null when no matching provider is set up.
function route(model, setup) {
  const wantsClaude = model !== "ChatGPT", wantsOpenAI = model === "Auto" || model === "ChatGPT";
  if (wantsClaude && setup.anthropic) return { provider: "anthropic", name: "Claude", model: claude[model] || claude.Claude };
  if (wantsOpenAI && setup.openai && setup.openaiModel) return { provider: "openai", name: "ChatGPT", model: setup.openaiModel };
  return null;
}

async function anthropic({ key, model, effort, system, messages, signal, onText }) {
  const client = new Anthropic({ apiKey: key, authToken: null, ...(override() && { baseURL: override() }) });
  try {
    const stream = client.beta.messages.stream({
      model, max_tokens: 64000, system, messages, output_config: { effort: effort.toLowerCase() },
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

const openaiHeaders = (key) => ({ Authorization: "Bearer " + key, "Content-Type": "application/json" });
const openaiURL = (route) => (override() || "https://api.openai.com") + "/v1/" + route;
async function openai({ key, model, system, messages, signal, onText }) {
  const input = messages.map((m) => ({ role: m.role, content: typeof m.content === "string" ? m.content : m.content.map((b) =>
    b.type === "image" ? { type: "input_image", image_url: `data:${b.source.media_type};base64,${b.source.data}` }
    : b.type === "document" ? { type: "input_file", filename: b.title || "file.pdf", file_data: `data:${b.source.media_type};base64,${b.source.data}` }
    : { type: "input_text", text: b.text }) }));
  let res;
  try { res = await fetch(openaiURL("responses"), { method: "POST", headers: openaiHeaders(key), signal, body: JSON.stringify({ model, instructions: system, input, stream: true, store: false }) }); }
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
module.exports = { route, check, stream: (provider, options) => (provider === "anthropic" ? anthropic : openai)(options), ProviderError };
