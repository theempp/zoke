// A loopback stand-in for both providers. Tests never reach a real or paid service.
const http = require("node:http");
module.exports = function fake() {
  const seen = [], mode = { next: "ok", delay: 0, compat: false };
  const server = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)).on("end", async () => {
      const key = req.headers["x-api-key"] || (req.headers.authorization || "").replace("Bearer ", "");
      const json = body ? JSON.parse(body) : null;
      seen.push({ url: req.url, key, body: json, beta: req.headers["anthropic-beta"] });
      const fail = (status, type) => { res.writeHead(status, { "content-type": "application/json", "x-should-retry": "false" }); res.end(JSON.stringify({ type: "error", error: { type, message: type } })); };
      const local = req.url.startsWith("/v1/chat/completions") || (req.url.startsWith("/v1/models") && mode.compat);
      if (!local && key !== "test-key") return fail(401, "authentication_error");
      if (local && key && key !== "test-key" && key !== "local") return fail(401, "authentication_error");
      if (req.url.startsWith("/v1/models")) { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ data: [{ id: "claude-opus-5-6", type: "model" }, { id: "gpt-test", object: "model" }, { id: "o3-mini", object: "model" }, ...(mode.compat ? [{ id: "llama-local", object: "model" }] : []), { id: "whisper-1", object: "model" }], has_more: false })); }
      if (mode.next === "limit") return fail(429, "rate_limit_error");
      res.writeHead(200, { "content-type": "text/event-stream" });
      const ask = JSON.stringify(json.messages || json.input), words = (mode.text || `Draft reply. ${ask.includes("Requested changes") ? "Revised as asked." : "First version."}`).split(/(?<= )/);
      const send = (e) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (req.url.startsWith("/v1/responses")) {
        for (const w of words) { send({ type: "response.output_text.delta", delta: w }); await wait(mode.delay); }
        if (mode.next === "cut") return res.destroy();
        send({ type: "response.completed", response: { model: json.model, status: "completed", usage: { input_tokens: 5, output_tokens: 7 } } });
        return res.end();
      }
      if (req.url.startsWith("/v1/chat/completions")) {
        for (const w of words) { res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: w } }] })}\n\n`); await wait(mode.delay); }
        if (mode.next === "cut") return res.destroy();
        res.write(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 4, completion_tokens: 6 } })}\n\n`);
        res.write("data: [DONE]\n\n");
        return res.end();
      }
      const refusal = mode.next === "refusal";
      send({ type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: json.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 11, output_tokens: 1 } } });
      if (!refusal) {
        send({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
        for (const w of words) { if (res.destroyed) return; send({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: w } }); await wait(mode.delay); }
        if (mode.next === "cut") return res.destroy();
        send({ type: "content_block_stop", index: 0 });
      }
      send({ type: "message_delta", delta: { stop_reason: refusal ? "refusal" : "end_turn", stop_sequence: null }, usage: { output_tokens: 9 } });
      send({ type: "message_stop" });
      res.end();
    });
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, seen, mode, close: () => { server.closeAllConnections(); server.close(); } })));
};
