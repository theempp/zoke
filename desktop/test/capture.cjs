// Captures the same screens at the same sizes from any Zoke page.
// CLI: node test/capture.cjs <html file> <output folder>
const fs = require("node:fs"), path = require("node:path");
const main = ["Home", "Projects", "Reviews", "Team", "Schedule"];
const rest = ["Agents", "Manage teams", "Project folders", "Skills", "Resources", "Runs", "Run reviews", "Settings"];
const sizes = [[1366, 768], [1440, 900], [1920, 1080], [2560, 1440], [3840, 2160]].map(([w, h]) => ({ name: `${w}x${h}`, w, h, scale: 1 }));
// Windows scaling shrinks the CSS viewport as it raises the pixel ratio.
for (const s of [1.25, 1.5, 1.75, 2]) sizes.push({ name: `1920x1080@${s * 100}`, w: Math.round(1920 / s), h: Math.round(1080 / s), scale: s });

async function screen(page, name) {
  const nav = page.getByRole("navigation", { name: "Pages" });
  const link = nav.getByRole("button", { name, exact: true });
  if (!(await link.isVisible())) await page.getByRole("button", { name: "All pages", exact: true }).click();
  await link.click();
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
}

async function capture(browser, url, out) {
  fs.mkdirSync(out, { recursive: true });
  const failures = [], queue = [...sizes];
  const work = async () => {
    for (let size; (size = queue.shift()); ) {
      const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.scale, reducedMotion: "reduce", serviceWorkers: "block" });
      page.setDefaultTimeout(5000);
      page.on("pageerror", (e) => failures.push(`${size.name}: ${e.message}`));
      await page.route(/^https?:/, (r) => { failures.push(`${size.name}: network ${r.request().url()}`); return r.abort(); });
      await page.goto(url);
      await page.getByLabel("Your prompt").waitFor();
      for (const name of size.name === "1440x900" ? [...main, ...rest] : main) {
        try {
          await screen(page, name);
          await page.screenshot({ path: path.join(out, `${size.name} ${name}.png`) });
        } catch (e) { failures.push(`${size.name} ${name}: ${e.message.split("\n")[0]}`); }
      }
      await page.close();
    }
  };
  await Promise.all([work(), work(), work()]);
  return failures;
}
module.exports = { capture, screen, sizes, main, rest };

if (require.main === module) (async () => {
  const browser = await require("playwright").chromium.launch();
  const failures = await capture(browser, require("node:url").pathToFileURL(path.resolve(process.argv[2])).href, process.argv[3]);
  await browser.close();
  console.log(fs.readdirSync(process.argv[3]).length, "captures", failures.length ? failures : "no failures");
  process.exitCode = failures.length ? 1 : 0;
})();
