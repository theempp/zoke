// Creates the update-signing key once. The private half stays outside the project and is never printed.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), { generateKeyPairSync } = require("node:crypto");
const file = process.env.ZOKE_UPDATE_KEY_FILE || path.join(os.homedir(), ".zoke", "update-signing-key.pem"), root = path.join(__dirname, "..");
if (fs.existsSync(file)) { console.log("A signing key already exists. Nothing was changed."); process.exit(0); }
if (!path.relative(root, file).startsWith("..") && !path.isAbsolute(path.relative(root, file))) throw Error("Keep the private key outside the project.");
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600, flag: "wx" });
fs.writeFileSync(path.join(root, "update-key.pub"), publicKey.export({ type: "spki", format: "pem" }));
console.log("Created. Back up the private key somewhere safe: without it, installed copies can't be updated.\nPrivate key: " + file + "\nPublic key:  update-key.pub (safe to commit)");
