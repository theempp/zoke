const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkInterfaces, checkProbe } = require("./isolation.cjs");
test("Windows requires loopback and rejects external interfaces", () => {
  const local = { lo: [{ internal: true, address: "127.0.0.1" }] };
  checkInterfaces(local);
  assert.throws(() => checkInterfaces({}));
  for (const address of ["192.168.1.1", "fe80::1"])
    assert.throws(() => checkInterfaces({ ...local, eth: [{ address, internal: false }] }));
});
test("reject connected sockets, timeouts and unrelated errors", () => {
  const result = { status: 0, stdout: "ENETUNREACH\r\n" };
  assert.equal(checkProbe(result, "win32"), "ENETUNREACH");
  assert.throws(() => checkProbe(result, "darwin"));
  for (const change of [{status: 1}, {error: Error("timeout")}, {stdout: "ETIMEDOUT"}, {stdout: "ECONNREFUSED"}, {stdout: ""}])
    assert.throws(() => checkProbe({...result, ...change}, "win32"));
});
