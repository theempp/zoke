const start = require("../server.cjs");
const { once } = require("node:events");
const fs = require("node:fs");
module.exports = async function fixture(comparison, confirmedAttempts) {
  const dir = fs.mkdtempSync(
    require("node:path").join(require("node:os").tmpdir(), "zoke-"),
  );
  let server;
  async function restart(prepareStore) {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (prepareStore) {
      const db = new (require("node:sqlite").DatabaseSync)(dir + "/zoke.sqlite");
      try {
        prepareStore(db);
      } finally {
        db.close();
      }
    }
    server = start(dir, 0, comparison, confirmedAttempts);
    await once(server, "listening");
    return "http://127.0.0.1:" + server.address().port + "/";
  }
  const url = await restart();
  const users = Object.entries(
    JSON.parse(fs.readFileSync(dir + "/logins.json")),
  );
  return {
    url,
    users,
    restart,
    expire() {
      const db = new (require("node:sqlite").DatabaseSync)(
        dir + "/zoke.sqlite",
      );
      db.exec("UPDATE sessions SET expires=0");
      db.close();
    },
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
};
