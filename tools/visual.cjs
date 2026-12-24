// Captures the UI at a base ref and in the working tree. Usage: node tools/visual.cjs [base-ref]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const base = process.argv[2] || "HEAD";
const out = path.join(root, "private", "verify");
const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe", maxBuffer: 1 << 28 });

async function capture(browser, source, label, temp) {
  const store = path.join(temp, "store-" + label);
  const server = require(path.join(source, "server.cjs"))(store, 0);
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const [name, password] = Object.entries(JSON.parse(fs.readFileSync(path.join(store, "logins.json"), "utf8")))[0];
  const problems = [];
  const shots = {};
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 930 }, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      page.on("pageerror", (e) => problems.push(`${label} ${width}: ${e.message}`));
      page.on("request", (r) => {
        if (!/^(?:data|blob):/.test(r.url()) && !r.url().startsWith(url)) problems.push(`${label} ${width}: outside request`);
      });
      const shoot = async (screen) => {
        if (await page.evaluate(() => document.body.scrollWidth > innerWidth)) problems.push(`${label} ${screen} ${width}: horizontal overflow`);
        const file = `${screen}-${width}-${label}.png`;
        shots[`${screen} ${width}`] = await page.screenshot({ path: path.join(out, file) });
      };
      await page.goto(url + "index.html");
      await shoot("landing");
      await page.goto(url + "app.html");
      await page.getByLabel("Username", { exact: true }).fill(name);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
      await page.locator("#identity").waitFor();
      await page.locator(".banner").evaluate((img) => img.decode());
      await shoot("home");
      await context.close();
    }
  } finally {
    await new Promise((done) => server.close(done));
  }
  return { problems, shots };
}

// Counts differing pixels. Chrome can vary a few pixels by one shade between identical runs.
async function difference(browser, before, after) {
  const page = await browser.newPage();
  const images = [before, after].map((b) => "data:image/png;base64," + b.toString("base64"));
  const count = await page.evaluate(async (sources) => {
    const [a, b] = await Promise.all(sources.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height).data;
    }));
    let faint = 0, clear = 0;
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.max(...[0, 1, 2].map((c) => Math.abs(a[i + c] - b[i + c])));
      if (delta > 2) clear++;
      else if (delta) faint++;
    }
    return clear || faint > 100 ? clear + faint : 0;
  }, images);
  await page.close();
  return count;
}

(async () => {
  let files;
  try {
    files = git("ls-tree", "-r", "--name-only", "-z", base, "server.cjs", "policy.cjs", "preview").toString().split("\0").filter(Boolean);
  } catch {
    throw Error(`Unknown base ref ${base}. Use a branch, tag or commit from git log.`);
  }
  if (!files.includes("server.cjs")) throw Error(`${base} has no server.cjs, so there is no earlier UI to compare. Choose another ref.`);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "zoke-visual-"));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const old = path.join(temp, "base");
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(old, file)), { recursive: true });
      fs.writeFileSync(path.join(old, file), git("show", base + ":" + file));
    }
    const before = await capture(browser, old, "before", temp);
    const after = await capture(browser, root, "after", temp);
    for (const screen of Object.keys(after.shots)) {
      const pixels = await difference(browser, before.shots[screen], after.shots[screen]);
      console.log(screen, pixels ? `CHANGED (${pixels} pixels)` : "unchanged");
    }
    console.log("Open both images for each changed screen: private/verify/<screen>-<width>-{before,after}.png");
    if (after.problems.length) throw Error([...new Set(after.problems)].join("\n"));
  } finally {
    await browser.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
