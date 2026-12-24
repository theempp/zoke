// Builds 04 Refined in a temporary copy, so docs/refined-home is never written.
// Usage: node tools/refined.cjs builds the working tree and runs its suite at every width.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { promisify } = require("node:util");
const { execFileSync, execFile } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const source = "docs/refined-home";
const modules = path.join(root, source, "node_modules");
const run = promisify(execFile);
const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe", maxBuffer: 1 << 28 });
const list = (...args) => git(...args).toString().split("\0").filter(Boolean);

// Without a ref, builds the files on disk. Returns the folder and its cleanup.
// shortcut: earlier refs build with today's node_modules, install per ref if a dependency upgrade must be compared.
async function build(ref) {
  if (!fs.existsSync(modules)) throw Error(`Refined dependencies are missing. Run npm ci --ignore-scripts in ${source}.`);
  let files;
  try {
    files = ref
      ? list("ls-tree", "-r", "--name-only", "-z", ref, source)
      : list("ls-files", "-co", "--exclude-standard", "-z", source).filter((f) => fs.existsSync(path.join(root, f)));
  } catch {
    throw Error(`Unknown base ref ${ref}. Use a branch, tag or commit from git log.`);
  }
  if (!files.includes(source + "/build.cjs")) throw Error(`${ref || "The working tree"} has no ${source}/build.cjs. Choose another ref.`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zoke-refined-"));
  const link = path.join(dir, "node_modules");
  const clean = () => {
    // Unlink first, so the recursive delete can never reach the real folder.
    if (fs.existsSync(link)) fs.unlinkSync(link);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    fs.symlinkSync(modules, link, "junction");
    for (const file of files) {
      const target = path.join(dir, path.relative(source, file));
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, ref ? git("show", ref + ":" + file) : fs.readFileSync(path.join(root, file)));
    }
    await run(process.execPath, ["build.cjs"], { cwd: dir });
    if (!fs.existsSync(path.join(dir, "index.html"))) throw Error("build.cjs finished without writing index.html");
  } catch (e) {
    clean();
    throw e;
  }
  return { dir, clean };
}

async function suite() {
  const { dir, clean } = await build();
  try {
    const widths = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).scripts.test.match(/\d+/g);
    const results = await Promise.allSettled(widths.map((w) => run(process.execPath, ["test.cjs", w], { cwd: dir })));
    for (const { value, reason } of results) console.log((value?.stdout || reason?.stdout || reason?.stderr || reason?.message || "").trim());
    if (results.some((r) => r.status === "rejected")) {
      const logs = path.join(root, ".claude", "state", "verify");
      fs.mkdirSync(logs, { recursive: true });
      for (const f of fs.readdirSync(dir).filter((f) => f.startsWith("failure-"))) {
        fs.copyFileSync(path.join(dir, f), path.join(logs, f));
        console.log("Screenshot: .claude/state/verify/" + f);
      }
      process.exitCode = 1;
    }
  } finally {
    clean();
  }
}

module.exports = { build, root };
if (require.main === module)
  suite().catch((e) => {
    console.error(e.stderr || e.message);
    process.exitCode = 1;
  });
