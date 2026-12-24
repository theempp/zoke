// Captures 04 Refined at a base ref and in the working tree. Usage: node tools/visual.cjs [base-ref]
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { build, root } = require("./refined.cjs");

const base = process.argv[2] || "HEAD";
const out = path.join(root, "private", "verify");
const SCREENS = ["Home", "Projects", "Reviews", "Team", "Schedule", "Settings"];

// Waits until two shots in a row match, so a transition that is still finishing is not reported as a change.
async function settled(page) {
  let last;
  for (let i = 0; i < 12; i++) {
    const shot = await page.screenshot({ animations: "disabled" });
    if (last?.equals(shot)) return shot;
    last = shot;
    await page.waitForTimeout(250);
  }
  return last;
}

async function capture(browser, dir, label) {
  const problems = [];
  const shots = {};
  await Promise.all([390, 1440].map(async (width) => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(10_000);
    page.on("pageerror", (e) => problems.push(`${label} ${width}: ${e.message}`));
    await page.route(/^https?:/, (r) => { problems.push(`${label} ${width}: outside request`); return r.abort(); });
    await page.goto(pathToFileURL(path.join(dir, "index.html")).href);
    await page.getByLabel("Your prompt").waitFor();
    const pages = page.getByRole("navigation", { name: "Pages" });
    for (const screen of SCREENS) {
      if (screen !== "Home") {
        const link = pages.getByRole("button", { name: screen, exact: true });
        if (!(await link.isVisible())) await page.getByRole("button", { name: "All pages", exact: true }).click();
        await link.click();
      }
      await page.mouse.move(3, 640);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.push(`${label} ${screen} ${width}: horizontal overflow`);
      const file = `${screen.toLowerCase()}-${width}-${label}.png`;
      shots[`${screen} ${width}`] = await settled(page);
      fs.writeFileSync(path.join(out, file), shots[`${screen} ${width}`]);
    }
    await page.close();
  }));
  return { problems, shots };
}

// Counts differing pixels. Chrome can vary a few pixels by up to three shades between identical runs.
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
      if (delta > 4) clear++;
      else if (delta) faint++;
    }
    return clear || faint > 100 ? clear + faint : 0;
  }, images);
  await page.close();
  return count;
}

(async () => {
  const builds = await Promise.allSettled([build(base), build()]);
  let browser;
  try {
    for (const b of builds) if (b.status === "rejected") throw b.reason;
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    // Partial redraws leave faint traces of the previous screen.
    browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-partial-raster", "--disable-low-res-tiling"] });
    const before = await capture(browser, builds[0].value.dir, "before");
    const after = await capture(browser, builds[1].value.dir, "after");
    for (const screen of Object.keys(after.shots).sort()) {
      const pixels = await difference(browser, before.shots[screen], after.shots[screen]);
      console.log(screen, pixels ? `CHANGED (${pixels} pixels)` : "unchanged");
    }
    console.log("Open both images for each changed screen: private/verify/<screen>-<width>-{before,after}.png");
    if (after.problems.length) throw Error([...new Set(after.problems)].join("\n"));
  } finally {
    await browser?.close();
    for (const b of builds) b.value?.clean();
  }
})().catch((e) => {
  console.error(e.stderr || e.message);
  process.exitCode = 1;
});
