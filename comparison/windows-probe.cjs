// Only run probes after confirming there is no non-loopback interface.
const assert = require("node:assert/strict");
const net = require("node:net");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

function checkInterfaces() {
  assert.equal(process.platform, "win32");
  assert.equal(process.env.ZOKE_OFFLINE, "1");
  assert.equal(process.env.OPENAI_AGENTS_DISABLE_TRACING, "1");
  assert(!process.env.OPENAI_API_KEY);
  const addresses = Object.values(os.networkInterfaces()).flat();
  assert(addresses.some((a) => a.address === "127.0.0.1"));
  assert(addresses.every((a) => a.internal && ["127.0.0.1", "::1"].includes(a.address)),
    "Network interface present. Use offline-windows.py with networking disabled.");
}

function checkChild() {
  checkInterfaces();
  const probe = spawnSync(process.execPath, [__filename, "child"], {
    encoding: "utf8", timeout: 10000,
  });
  assert.equal(probe.status, 0, probe.stderr || String(probe.error));
  assert.equal(probe.stdout.trim(), "child loopback OK, IPv4 and IPv6 ENETUNREACH");
}

async function test() {
  checkInterfaces();
  for (const host of ["192.0.2.1", "2001:db8::1"]) {
    await new Promise((resolve, reject) => {
      const socket = net.connect(443, host);
      socket.setTimeout(2000, () => socket.destroy(Error("Network probe timed out")));
      socket.once("connect", () => socket.destroy(Error("Network probe escaped")));
      socket.once("error", (e) => e.code === "ENETUNREACH" ? resolve() : reject(e));
    });
  }
  const server = net.createServer((client) => client.end("local"));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    const socket = net.connect(server.address().port, "127.0.0.1");
    let data = "";
    for await (const chunk of socket) data += chunk;
    assert.equal(data, "local");
  } finally { server.close(); }
  const child = process.argv[2] === "child";
  if (!child) checkChild();
  console.log((child ? "child" : "parent + child") + " loopback OK, IPv4 and IPv6 ENETUNREACH");
}

module.exports = { checkChild };
if (require.main === module) test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
