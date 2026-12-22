// Windows Sandbox or sandbox-exec blocks non-loopback sockets for this process and descendants.
// This second layer detects even a caught connection attempt by a Node adapter.
const { Socket } = require("node:net");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const ports = new Set();
let attempts = 0;
function guard() {
  assert.equal(process.env.ZOKE_OFFLINE, "1", "Use the offline launcher for this OS");
  assert.equal(process.env.OPENAI_AGENTS_DISABLE_TRACING, "1");
  assert(!process.env.OPENAI_API_KEY);
  if (process.platform === "win32") {
    require("./windows-probe.cjs").checkChild();
  } else {
    const probe = spawnSync(
      process.execPath,
      [
        "-e",
        `
      const s=require("node:net").connect(443,"192.0.2.1");
      s.on("error",e=>process.exit(e.code==="EPERM"?0:1));
      s.on("connect",()=>process.exit(1));`,
      ],
      { timeout: 2500 },
    );
    assert.equal(probe.status, 0, "OS sandbox failed");
  }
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
  return { sandbox: process.platform === "win32" ? "ENETUNREACH" : "EPERM", nodeAttempts: attempts };
}
module.exports = { guard, allow, verify };
