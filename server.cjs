const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const {
  randomBytes,
  randomUUID,
  createHash,
  scryptSync,
  timingSafeEqual,
} = require("node:crypto");
const { command, Denied, access, upgradeDrafts } = require("./policy.cjs");
const { identify, pack, unpack, migrate } = require("./identities.cjs");
const initial = require("./preview/sample.js");
const secret = () => randomBytes(24).toString("base64url");
const digest = (token) => createHash("sha256").update(token).digest("hex");
const lifetime = 8 * 3600;

function openStore(dir, comparison) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(dir, "zoke.sqlite"));
  db.exec(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT, verifier BLOB,
      version INTEGER DEFAULT 0, state TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS zoki_owner (
      slot INTEGER PRIMARY KEY CHECK(slot=1), workspace TEXT UNIQUE NOT NULL REFERENCES workspaces(id)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, workspace TEXT REFERENCES workspaces(id), expires INTEGER
    );
    CREATE TABLE IF NOT EXISTS media (
      workspace TEXT REFERENCES workspaces(id), kind TEXT, mime TEXT, content BLOB,
      PRIMARY KEY (workspace, kind)
    );
  `);
  if (db.prepare("PRAGMA user_version").get().user_version === 0) {
    db.exec("BEGIN IMMEDIATE");
    for (const row of db
      .prepare("SELECT id,state FROM workspaces WHERE version>0")
      .all()) {
      const state = JSON.parse(row.state);
      state.approved = false;
      state.memory = false;
      for (const a of state.agents) a[3] = false;
      for (const g of state.groups) {
        delete g.requests;
        delete g.assignment;
      }
      db.prepare(
        "UPDATE workspaces SET state=?,version=version+1 WHERE id=?",
      ).run(JSON.stringify(state), row.id);
    }
    db.exec("PRAGMA user_version=1; COMMIT");
  }
  // The isolated comparison fixture owns a separate deterministic schema.
  if (!comparison) {
    try {
      migrate(db);
    } catch (error) {
      db.close();
      throw error;
    }
  }
  if (db.prepare("SELECT count(*) AS n FROM workspaces").get().n) return db;
  const logins = {};
  db.exec("BEGIN");
  for (const [index, name] of ["Aster", "Birch", "Clover", "Dune"].entries()) {
    const id = comparison ? "fixture-" + name : randomUUID(),
      salt = secret(),
      password = secret();
    logins[name] = password;
    db.prepare(
      "INSERT INTO workspaces(id,name,salt,verifier,state) VALUES(?,?,?,?,?)",
    ).run(
      id,
      name,
      salt,
      scryptSync(password, salt, 64),
      JSON.stringify(comparison ? comparison.seed(id) : pack(identify(initial()))),
    );
    const add = (kind, type, data) =>
      db
        .prepare("INSERT INTO media VALUES(?,?,?,?)")
        .run(id, kind, type, Buffer.from(data));
    add(
      "attachment",
      "text/plain; charset=utf-8",
      name +
        " · Kite launch · 50 shirts\nNorth Mill · $8 each, shipping pending\nRidge · $8.50 each + $12 shipping\nField · $9 each, free shipping\n",
    );
    const svg = fs.readFileSync(
      path.join(__dirname, "preview/shirts.svg"),
      "utf8",
    );
    add(
      "thumbnail",
      "image/svg+xml",
      svg.replace("</svg>", `<title>${name} samples</title></svg>`),
    );
    // One second of synthetic 8-bit mono audio, distinct for each fixture.
    const wav = Buffer.alloc(8044);
    wav.write("RIFF");
    wav.writeUInt32LE(8036, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(8000, 40);
    for (let i = 0; i < 8000; i++)
      wav[44 + i] =
        128 + 22 * Math.sin((i * 2 * Math.PI * (330 + 55 * index)) / 8000);
    add("recording", "audio/wav", wav);
  }
  fs.writeFileSync(
    path.join(dir, "logins.json"),
    JSON.stringify(logins, null, 2),
    { flag: "wx", mode: 0o600 },
  );
  db.exec("COMMIT");
  return db;
}

const assets = {
  "app.html": "text/html",
  "index.html": "text/html",
  "style.css": "text/css",
  "app.js": "text/javascript",
  "icons.js": "text/javascript",
  "session.js": "text/javascript",
  "workspace1440.png": "image/png",
  "workspace390.png": "image/png",
};

function publicState(state) {
  for (const g of state.groups)
    if (g.supplierTask) delete g.supplierTask.checkpoint;
  return state;
}

async function signedVoice({ agentId, key, request = fetch }) {
  const options = { headers: { "xi-api-key": key }, redirect: "error", signal: AbortSignal.timeout(8000) };
  const get = async route => {
    const response = await request("https://api.elevenlabs.io/v1/convai/" + route, options);
    if (!response.ok) throw new Error("Voice unavailable");
    return response.json();
  };
  const agent = await get("agents/" + encodeURIComponent(agentId));
  if (agent.agent_id !== agentId || agent.platform_settings?.auth?.enable_auth !== true ||
      agent.conversation_config?.tts?.voice_id !== "F9ouWFOKQi80JiC8qo7i")
    throw new Error("Unexpected voice configuration");
  const { signed_url } = await get("conversation/get-signed-url?agent_id=" + encodeURIComponent(agentId));
  const url = new URL(signed_url);
  if (url.origin !== "wss://api.elevenlabs.io" || url.pathname !== "/v1/convai/conversation" ||
      !url.searchParams.get("conversation_signature")) throw new Error("Invalid voice session");
  return { signed_url };
}

function start(dir, port = 0, comparison, confirmedAttempts, provider) {
  // One outstanding choice per session. Restart and eviction fail closed.
  const leadershipReviews = new Map();
  const db = openStore(dir, comparison);
  const server = http.createServer(async (req, res) => {
    const host = "127.0.0.1:" + server.address().port;
    const cookie = "zoke" + server.address().port;
    const send = (code, data = {}, type = "application/json") => {
      res.writeHead(code, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
      });
      res.end(type === "application/json" ? JSON.stringify(data) : data);
    };
    try {
      const get = req.method === "GET";
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== "http://" + host) ||
        (!get &&
          (req.headers.origin !== "http://" + host ||
            req.headers["content-type"] !== "application/json"))
      )
        return send(403);
      const { pathname, searchParams } = new URL(req.url, "http://" + host);
      const file = pathname === "/" ? "app.html" : pathname.slice(1);
      if (comparison && get && file === "app.js") {
        const app = fs.readFileSync(
          path.join(__dirname, "preview/app.js"),
          "utf8",
        );
        const controls = fs.readFileSync(
          path.join(__dirname, "comparison/controls.js"),
          "utf8",
        );
        return send(200, app + "\n" + controls, assets[file]);
      }
      if (get && Object.hasOwn(assets, file))
        return send(
          200,
          fs.readFileSync(path.join(__dirname, "preview", file)),
          assets[file],
        );
      if (!pathname.startsWith("/api/")) return send(404);
      let body;
      if (!get) {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          if ((size += chunk.length) > 1024 * 1024) return send(413);
          chunks.push(chunk);
        }
        try {
          body = JSON.parse(Buffer.concat(chunks));
        } catch {
          return send(400);
        }
        if (!body || typeof body !== "object") return send(400);
      }
      const token = (req.headers.cookie || "")
        .split(/; */)
        .find((c) => c.startsWith(cookie + "="))
        ?.slice(cookie.length + 1);
      const hash = digest(token || "");
      const revoke = () =>
        db
          .prepare("DELETE FROM sessions WHERE hash=? OR expires<=?")
          .run(hash, Date.now());
      const setCookie = (value, age) =>
        res.setHeader(
          "Set-Cookie",
          `${cookie}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`,
        );
      if (req.method === "POST" && pathname === "/api/login") {
        if (typeof body.name !== "string" || typeof body.password !== "string")
          return send(400);
        const user = db
          .prepare("SELECT id,salt,verifier FROM workspaces WHERE name=?")
          .get(body.name);
        if (
          !user ||
          !timingSafeEqual(
            user.verifier,
            scryptSync(body.password, user.salt, 64),
          )
        )
          return send(401);
        revoke();
        const value = secret();
        db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
          digest(value),
          user.id,
          Date.now() + lifetime * 1000,
        );
        setCookie(value, lifetime);
        return send(200);
      }
      const user = db
        .prepare(
          `SELECT id,name,version,state,expires FROM sessions JOIN workspaces ON workspace=id
        WHERE hash=? AND expires>?`,
        )
        .get(hash, Date.now());
      if (!user) return send(401);
      const base = "/api/workspaces/" + user.id;
      const readState = () => {
        const stored = JSON.parse(user.state);
        return comparison ? stored : upgradeDrafts(unpack(stored));
      };
      const info = {
        name: user.name,
        base,
        version: user.version,
        expires: user.expires,
      };
      if (get && pathname === "/api/session") return send(200, info);
      if (!pathname.startsWith(base + "/")) return send(404);
      const resource = pathname.slice(base.length + 1);
      if (req.method === "POST" && resource === "logout") {
        revoke();
        setCookie("", 0);
        return send(200);
      }
      if (get && resource === "state")
        return send(200, { ...info, state: publicState(readState()) });
      if (resource === "state" && req.method === "PUT") return send(403);
      if (resource === "commands" && req.method === "POST") {
        if (body.version !== user.version) return send(409);
        if (
          Object.keys(body).length !== 2 ||
          !body.command ||
          typeof body.command !== "object"
        )
          return send(400);
        const current = {
          leadershipReview: leadershipReviews.get(hash),
          workspace: user.id,
          version: user.version,
          state: readState(),
          confirmedAttempts,
        };
        // Async research may overlap a revocation, handoff or sign-out.
        current.requireFresh = () => {
          const latest = db
            .prepare(
              "SELECT version FROM sessions JOIN workspaces ON workspace=id WHERE hash=? AND workspace=? AND expires>?",
            )
            .get(hash, user.id, Date.now());
          if (!latest) throw new Denied(401);
          if (latest.version !== user.version) throw new Denied(409);
        };
        if (body.command.type === "zokiConnect") {
          if (Object.keys(body.command).length !== 1) return send(400);
          if (comparison || !provider || provider.workspace !== user.id) return send(403);
          if (!db.prepare("SELECT 1 FROM zoki_owner WHERE slot=1 AND workspace=?").get(user.id))
            return send(403);
          if (!provider.key || !provider.agentId) return send(503);
          let session;
          try { session = await signedVoice(provider); }
          catch { return send(502); }
          current.requireFresh();
          return send(200, session);
        }
        const state = comparison
          ? await comparison.execute(current, body.command)
          : command(current, body.command);
        current.requireFresh();
        if (!comparison && body.command.type === "reviewLeadership") {
          const confirmation = randomUUID();
          leadershipReviews.set(hash, { confirmation, version: user.version, ...state });
          if (leadershipReviews.size > 1024)
            leadershipReviews.delete(leadershipReviews.keys().next().value);
          return send(200, { version: user.version, confirmation, from: state.from, to: state.to });
        }
        if (!comparison && body.command.type === "cancelLeadership") {
          leadershipReviews.delete(hash);
          return send(200, { version: user.version });
        }
        const data = JSON.stringify(comparison ? state : pack(state));
        if (Buffer.byteLength(data) > 1024 * 1024) return send(413);
        const result = db
          .prepare(
            "UPDATE workspaces SET state=?,version=version+1 WHERE id=? AND version=?",
          )
          .run(data, user.id, user.version);
        if (!result.changes) return send(409);
        leadershipReviews.delete(hash);
        return send(200, { version: user.version + 1, state: publicState(state) });
      }
      if (get && resource === "access") {
        const group = searchParams.get("group");
        if (!group) return send(400);
        return send(
          200,
          access(
            {
              workspace: user.id,
              version: user.version,
              state: readState(),
            },
            /^\d+$/.test(group) ? Number(group) : group,
          ),
        );
      }
      if (get && resource === "search") {
        const q = (searchParams.get("q") || "").trim().toLowerCase();
        const s = readState();
        const entries = [
          ...s.groups.flatMap((g) => [g.name, g.job]),
          ...s.agents.flat(),
          ...s.notes,
          ...Object.values(s.messages)
            .flat()
            .map((m) => m.text),
        ];
        return send(
          200,
          q
            ? entries
                .filter(
                  (v) => typeof v === "string" && v.toLowerCase().includes(q),
                )
                .slice(0, 50)
            : [],
        );
      }
      if (get) {
        const media = db
          .prepare(
            "SELECT mime,content FROM media WHERE workspace=? AND kind=?",
          )
          .get(user.id, resource);
        if (media) return send(200, media.content, media.mime);
      }
      send(404);
    } catch (error) {
      if (error instanceof Denied) return send(error.status);
      console.error(error.message);
      send(500);
    }
  });
  server.on("close", () => db.close());
  return server.listen(port, "127.0.0.1");
}
// Provisioned locally, never by HTTP. No plaintext owner password in demo logins.
start.addOwner = function addOwner(dir, password) {
  if (typeof password !== "string" || password.length < 32) throw Error("Invalid owner credential");
  const db = openStore(dir);
  try {
    const id = randomUUID(), salt = secret();
    const state = initial();
    state.agents[0] = ["Zoki", "Personal assistant", "Help me decide what to do next"];
    state.agents[1] = ["Mira", "Researcher", "Check sources", false];
    state.agents.length = state.colors.length = 2;
    state.groups = [{ name: "Personal", ids: [0, 1], job: "Plan my work", saved: true }];
    db.exec("BEGIN IMMEDIATE");
    db.prepare("INSERT INTO workspaces(id,name,salt,verifier,state) VALUES(?,?,?,?,?)")
      .run(id, "Enzo", salt, scryptSync(password, salt, 64), JSON.stringify(pack(identify(state))));
    db.prepare("INSERT INTO zoki_owner(slot,workspace) VALUES(1,?)").run(id);
    db.exec("COMMIT");
    return id;
  } finally { db.close(); }
};
module.exports = start;
if (require.main === module) {
  const config = path.join(__dirname, "private/zoki.json");
  const provider = process.env.ZOKE_OFFLINE !== "1" && fs.existsSync(config)
    ? { ...JSON.parse(fs.readFileSync(config, "utf8")), key: process.env.ELEVENLABS_API_KEY }
    : undefined;
  const server = start(path.join(__dirname, "private/zoke"), 4371, undefined, undefined, provider);
  server.once("listening", () =>
    console.log(
      "Zoke at http://127.0.0.1:4371/ · fictional credentials in private/zoke/logins.json",
    ),
  );
}
