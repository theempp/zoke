const assert = require("node:assert/strict");
const fixture = require("./fixture.cjs");
(async () => {
  const test = await fixture();
  let url = test.url;
  async function call(cookie, path, status = 200, method = "GET", body) {
    const r = await fetch(new URL(path, url), {
      method,
      headers: {
        cookie,
        origin: new URL(url).origin,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, status, method + " " + path);
    assert.equal(r.headers.get("cache-control"), "no-store");
    if (status !== 200) assert.equal(await r.text(), "{}");
    return r;
  }
  async function login(name, password) {
    const r = await call("", "/api/login", 200, "POST", { name, password });
    const cookie = r.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    return cookie.split(";")[0];
  }
  const accounts = [];
  try {
    await call("", "/api/session", 401);
    await call("", "/api/login", 401, "POST", {
      name: test.users[0][0],
      password: "invalid",
    });
    await call("", "/private/zoke/logins.json", 404);
    assert.equal(
      (
        await fetch(url + "api/login", {
          method: "POST",
          headers: {
            origin: "http://localhost",
            "content-type": "application/json",
          },
          body: "{}",
        })
      ).status,
      403,
    );
    for (const [i, [name, password]] of test.users.entries()) {
      const cookie = await login(name, password);
      const { base } = await (await call(cookie, "/api/session")).json();
      let { state, version } = await (
        await call(cookie, base + "/state")
      ).json();
      assert.equal(version, 0);
      const marker = name + "-private";
      async function apply(command, status = 200) {
        const response = await call(
          cookie,
          base + "/commands",
          status,
          "POST",
          { version, command },
        );
        if (status === 200) ({ state, version } = await response.json());
      }
      await apply({ type: "rename", name: marker });
      await apply({
        type: "group",
        name: marker + " project",
        job: marker + " job",
        ids: [1, 2],
        project: true,
        saved: false,
        mode: "leader",
        lead: 1,
      });
      await apply({ type: "message", room: "g1", text: marker + " message" });
      await apply({ type: "settings", memory: !!(i % 2), reminder: i < 2 });
      await apply({ type: "quote", price: 10 + i, note: null, revision: 1 });
      if (i > 1) await apply({ type: "approveDraft", revision: 1 });
      await apply({ type: "rehearse", group: 1 });
      if (i % 2)
        await apply({
          type: "decide",
          group: 1,
          id: state.groups[1].requests[0].id,
          decision: "Approved",
        });
      await call(cookie, base + "/state", 403, "PUT", {
        state: { ...state, approved: !state.approved },
        version,
      });
      await call(cookie, base + "/commands", 409, "POST", {
        version: version - 1,
        command: { type: "reset" },
      });
      const resources = [
        "/state",
        "/access?group=1",
        "/search?q=" + marker,
        "/attachment",
        "/thumbnail",
        "/recording",
      ];
      const media = [];
      for (const path of resources.slice(3)) {
        const data = Buffer.from(
          await (await call(cookie, base + path)).arrayBuffer(),
        );
        assert.ok(data.length > 40);
        if (path === "/recording")
          assert.equal(data.toString("ascii", 0, 4), "RIFF");
        else assert.ok(data.includes(name));
        assert.ok(
          accounts.every(
            (other) => !other.media.some((bytes) => bytes.equals(data)),
          ),
        );
        media.push(data);
      }
      accounts.push({ cookie, base, state, resources, marker, media, version });
    }
    async function verify(owner) {
      const { cookie, base, state, marker, resources, media } = owner;
      const result = await (await call(cookie, base + "/state")).json();
      assert.deepEqual(result.state, state);
      assert.equal(result.version, owner.version);
      const hits = await (
        await call(cookie, base + "/search?q=" + marker)
      ).json();
      assert.ok(
        hits.includes(marker + " project") &&
          hits.includes(marker + " message"),
      );
      for (const [i, path] of resources.slice(3).entries())
        assert.deepEqual(
          Buffer.from(await (await call(cookie, base + path)).arrayBuffer()),
          media[i],
        );
    }
    let pairs = 0;
    for (const owner of accounts) {
      await verify(owner);
      for (const other of accounts) {
        if (other === owner) continue;
        for (const path of owner.resources)
          await call(other.cookie, owner.base + path, 404);
        await call(other.cookie, owner.base + "/state", 404, "PUT", {
          state: other.state,
          version: 1,
        });
        const foreign = owner.state.groups[1].requests[1];
        for (const command of [
          { type: "decide", group: 1, id: foreign.id, decision: "Approved" },
          {
            type: "dryRun",
            group: 1,
            id: foreign.id,
            payload: foreign.payload,
            delegated: false,
          },
          { type: "revoke", group: 1, id: foreign.id },
        ]) {
          await call(other.cookie, owner.base + "/commands", 404, "POST", {
            command,
            version: owner.version,
          });
          await call(other.cookie, other.base + "/commands", 403, "POST", {
            command,
            version: other.version,
          });
        }
        await call(other.cookie, owner.base + "/logout", 404, "POST", {});
        assert.deepEqual(
          await (
            await call(other.cookie, other.base + "/search?q=" + owner.marker)
          ).json(),
          [],
        );
        await verify(owner);
        console.log(other.marker, "→", owner.marker, "denied, owner intact");
        pairs++;
      }
    }
    assert.equal(pairs, 12);
    for (const { cookie, base, resources, state } of accounts) {
      await call(cookie, base + "/logout", 200, "POST", {});
      await call(cookie, "/api/session", 401);
      for (const path of resources) {
        await call(cookie, base + path, 401);
        await call("", base + path, 401);
      }
      await call(cookie, base + "/commands", 401, "POST", {
        command: { type: "reset" },
      });
      await call(cookie, base + "/state", 401, "PUT", { state, version: 1 });
    }
    url = await test.restart();
    for (const [i, owner] of accounts.entries()) {
      owner.cookie = await login(...test.users[i]);
      await verify(owner);
    }
    test.expire();
    for (const { cookie, base, resources } of accounts) {
      for (const path of resources) await call(cookie, base + path, 401);
    }
    console.log("4 owners, 12 pairs, revocation and SQLite reopen OK");
  } finally {
    await test.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
