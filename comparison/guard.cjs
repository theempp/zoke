// The isolated environment blocks non-loopback sockets for this process and descendants.
// This second layer detects even a caught connection attempt by a Node adapter.
const { Socket } = require("node:net");
const assert = require("node:assert/strict");
const { probe } = require("./isolation.cjs");
let sandbox;
const ports = new Set();
let attempts = 0;
function guard() {
  assert.equal(process.env.ZOKE_OFFLINE, "1", "Use the offline launcher");
  assert.equal(process.env.OPENAI_AGENTS_DISABLE_TRACING, "1");
  assert(!process.env.OPENAI_API_KEY);
  sandbox = probe();
  const connect = Socket.prototype.connect;
  Socket.prototype.connect = function (...args) {
    const a = Array.isArray(args[0]) ? args[0] : args;
    const opts = typeof a[0] === "object" ? a[0] : { port: a[0], host: a[1] };
    if (opts.host !== "127.0.0.1" || !ports.has(Number(opts.port))) {
      attempts++;
      throw Error("Unexpected connection");
    }
    return connect.apply(this, args);
  };
  assert.throws(
    () => new Socket().connect(443, "example.invalid"),
    /Unexpected connection/,
  );
  attempts = 0;
}
function allow(url) {
  ports.clear();
  ports.add(Number(new URL(url).port));
}
function verify() {
  assert.equal(attempts, 0);
  return { sandbox, nodeAttempts: attempts };
}
module.exports = { guard, allow, verify };
