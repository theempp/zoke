// Builds, checks, signs and verifies one release. Publishes nothing.
//   npm run dist                    build the version in package.json
//   npm run dist -- patch           raise the version first (patch, minor, major or an exact x.y.z)
//   ZOKE_FEED=https://…             where installed copies look for updates. Without it, updates are off in the build.
//   ZOKE_UPDATE_KEY or _KEY_FILE    the private update key (text for CI, a file on your PC)
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), { execSync } = require("node:child_process");
const { createHash, createPrivateKey, createPublicKey, sign } = require("node:crypto"), { build, Platform } = require("electron-builder"), yaml = require("js-yaml");
const { verified, newer, secure } = require("../app/updater.cjs");
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");

async function release({ version, feed = process.env.ZOKE_FEED || "", key, publicKey, out = path.join(root, "release"), extra = {}, quiet } = {}) {
  const pkg = JSON.parse(read("package.json"));
  version ||= pkg.version;
  // "local" is the signed folder on this PC (tools/ship.cjs). Everything else is a hosted release.
  if (feed && feed !== "local" && !secure(feed)) throw Error("The update address must use https.");
  if (feed && !key) throw Error("A build with updates needs the signing key.");
  if (key && createPublicKey(key).export({ type: "spki", format: "pem" }).trim() !== publicKey.trim()) throw Error("The private key doesn't match update-key.pub. Installed copies would refuse this release.");
  const notes = (read("CHANGELOG.md").split(/^## /m).find((s) => s.startsWith(version + "\n") || s.startsWith(version + " ")) || "").split("\n").slice(1).join("\n").trim();
  if (!notes && !extra.notes) throw Error(`CHANGELOG.md has no "## ${version}" section.`);
  const dir = path.join(out, version), config = path.join(root, ".captures", `release-${version}-${process.pid}`, "release.json");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(config), { recursive: true });
  fs.writeFileSync(config, JSON.stringify({ feed, publicKey: feed ? publicKey : "" }));
  const signing = !!(process.env.CSC_LINK || process.env.WIN_CSC_LINK);
  try {
    // release.json is written per build, so the source tree can never carry a live address.
    await build({ targets: Platform.WINDOWS.createTarget("nsis"), projectDir: root, publish: "never", config: {
      appId: "app.zoke.desktop", productName: "Zoke", copyright: "Zoke", directories: { output: dir }, extraMetadata: { version, ...extra.metadata },
      files: ["app/**/*", "package.json", { from: path.dirname(config), to: "app" }, ...(extra.files || [])],
      asar: true, compression: "normal", npmRebuild: false, forceCodeSigning: false, electronLanguages: ["en-US"],
      electronFuses: { runAsNode: false, enableCookieEncryption: true, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, enableEmbeddedAsarIntegrityValidation: true, onlyLoadAppFromAsar: true },
      win: { icon: "app/icon.ico", requestedExecutionLevel: "asInvoker" },
      nsis: { oneClick: true, perMachine: false, packElevateHelper: false, createDesktopShortcut: false, createStartMenuShortcut: true, shortcutName: "Zoke", artifactName: "Zoke-Setup-${version}.exe", deleteAppDataOnUninstall: false, include: "installer.nsh", differentialPackage: true },
      publish: feed ? [{ provider: "generic", url: feed === "local" ? "https://local.invalid" : feed }] : null, releaseInfo: { releaseNotes: extra.notes || notes }, ...extra.config,
    } });
  } finally { fs.rmSync(path.dirname(config), { recursive: true, force: true }); }
  const setup = path.join(dir, `Zoke-Setup-${version}.exe`), bytes = fs.readFileSync(setup), sha512 = createHash("sha512").update(bytes).digest("base64");
  if (feed) {
    const file = path.join(dir, "latest.yml"), manifest = fs.readFileSync(file), info = yaml.load(manifest.toString("utf8"));
    if (info.version !== version || info.files[0].sha512 !== sha512) throw Error("The manifest doesn't describe this installer.");
    fs.writeFileSync(file + ".sig", sign(null, manifest, createPrivateKey(key)).toString("base64") + "\n");
    if (!verified(manifest, fs.readFileSync(file + ".sig", "utf8"), publicKey)) throw Error("The new signature doesn't verify.");
  }
  // The name people download never changes; the versioned name is what updates use.
  fs.copyFileSync(setup, path.join(dir, "Zoke-Setup.exe"));
  fs.writeFileSync(path.join(dir, "SHA256SUMS.txt"), `${createHash("sha256").update(bytes).digest("hex")}  Zoke-Setup.exe\n`);
  if (!quiet) console.log(`Built ${version}\n  Installer: ${path.join(dir, "Zoke-Setup.exe")}\n  Updates: ${feed ? "signed, " + feed : "off (no ZOKE_FEED)"}\n  Windows signature: ${signing ? "requested" : "none (no certificate)"}\n  Published: no`);
  return { dir, setup, version };
}
function raise(kind, notes) {
  const pkg = JSON.parse(read("package.json")), [a, b, c] = pkg.version.split(".").map(Number);
  const next = { patch: `${a}.${b}.${c + 1}`, minor: `${a}.${b + 1}.0`, major: `${a + 1}.0.0` }[kind] || kind;
  if (!/^\d+\.\d+\.\d+$/.test(next) || !newer(next, pkg.version)) throw Error(`${next} isn't newer than ${pkg.version}.`);
  const log = read("CHANGELOG.md"), written = log.includes(`## ${next}\n`);
  if (!written && !notes) throw Error(`Say what changed, or add a "## ${next}" section to CHANGELOG.md first.`);
  if (!written) fs.writeFileSync(path.join(root, "CHANGELOG.md"), log.replace(/^## /m, () => `## ${next}\n${notes}\n\n## `));
  execSync(`npm version ${next} --no-git-tag-version`, { cwd: root, stdio: "ignore" });
  return next;
}
function signingKey() {
  const file = process.env.ZOKE_UPDATE_KEY_FILE || path.join(os.homedir(), ".zoke", "update-signing-key.pem"), pub = path.join(root, "update-key.pub");
  return { key: process.env.ZOKE_UPDATE_KEY || (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null), publicKey: fs.existsSync(pub) ? fs.readFileSync(pub, "utf8") : "" };
}
module.exports = { release, raise, signingKey };

if (require.main === module) (async () => {
  if (process.env.ZOKE_FEED === "local") throw Error("Use npm run ship for the channel on this PC. npm run dist is for hosted releases.");
  if (process.argv[2]) raise(process.argv[2]);
  execSync("npm run build", { cwd: root, stdio: "inherit" });
  await release(signingKey());
})().catch((e) => { console.error(e.message); process.exit(1); });
