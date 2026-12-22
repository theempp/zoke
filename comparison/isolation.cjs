const assert = require("node:assert/strict");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

function checkInterfaces(interfaces) {
  const addresses = Object.values(interfaces).flat();
  assert(addresses.some(a => a.internal && a.address === "127.0.0.1"),
    "IPv4 loopback unavailable");
  assert(addresses.every(a => a.internal),
    "Use a disconnected Windows guest with no external interfaces");
}

function checkProbe(result, platform) {
  if (result.error) throw result.error;
  assert.equal(result.status, 0, "Outbound probe failed");
  const code = result.stdout.trim();
  const allowed = platform === "win32"
    ? ["EACCES", "ENETUNREACH", "EHOSTUNREACH", "EADDRNOTAVAIL"]
    : ["EPERM"];
  assert(allowed.includes(code), "Unexpected network probe result: " + code);
  return code;
}

function probe() {
  if (process.platform === "win32") checkInterfaces(os.networkInterfaces());
  const result = spawnSync(process.execPath, ["-e", `
    const s = require("node:net").connect(443, "192.0.2.1");
    s.on("error", e => console.log(e.code));
    s.on("connect", () => process.exit(1));
  `], { timeout: 2500, encoding: "utf8" });
  return checkProbe(result, process.platform);
}
module.exports = { checkInterfaces, checkProbe, probe };
