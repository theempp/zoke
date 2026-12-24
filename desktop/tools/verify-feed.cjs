// Checks a feed exactly as an installed copy would: signature first, then the installer's hash.
//   node tools/verify-feed.cjs https://… [expected version]
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto"), yaml = require("js-yaml"), { verified, secure } = require("../app/updater.cjs");
(async () => {
  const feed = (process.argv[2] || "").replace(/\/?$/, "/"); if (!secure(feed)) throw Error("Give an https address.");
  const get = async (n) => { const r = await fetch(new URL(n, feed), { cache: "no-store" }); if (!r.ok) throw Error(`${n}: HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
  const manifest = await get("latest.yml"), signature = (await get("latest.yml.sig")).toString();
  if (!verified(manifest, signature, fs.readFileSync(path.join(__dirname, "../update-key.pub"), "utf8"))) throw Error("The signature is not valid. Take this release down.");
  const info = yaml.load(manifest.toString()); if (process.argv[3] && info.version !== process.argv[3]) throw Error(`The feed offers ${info.version}, expected ${process.argv[3]}.`);
  const file = info.files[0], hash = createHash("sha512").update(await get(file.url)).digest("base64"); if (hash !== file.sha512) throw Error("The installer doesn't match the signed manifest.");
  console.log(`Verified: ${info.version} is live, signed and complete.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
