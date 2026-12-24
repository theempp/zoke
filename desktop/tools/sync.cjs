// Copies the Zoki policy engine from the repo root, unmodified, so the app always ships the committed backend.
const fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..", ".."), out = path.join(__dirname, "..", "app", "zoki");
fs.rmSync(out, { recursive: true, force: true });
for (const file of ["policy.cjs", "identities.cjs", "preview/sample.js"]) {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.copyFileSync(path.join(root, file), path.join(out, file));
}
