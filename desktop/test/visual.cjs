// Compares the real app with the approved captures at every agreed size and Windows scaling.
// The notch was removed on purpose and the data and dates are real, so it measures the frame and flags large shifts;
// test/capture.cjs makes the approved set and .captures/visual holds both for looking at side by side.
const fs = require("node:fs"), path = require("node:path"), fill = require("./fixture.cjs"), { launch, root } = require("./launch.cjs"), { screen, sizes, main } = require("./capture.cjs");
const approved = path.join(root, ".captures", "approved"), out = path.join(root, ".captures", "visual"), LIMIT = 0.12;
(async () => {
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const dirs = [0, 1, 2].map((i) => path.join(root, ".captures", "visual-data" + i)), queue = [...sizes], rows = [];
  for (const d of dirs) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); await fill(d); }
  await Promise.all(dirs.map(async (dir) => {
    const app = await launch(dir), { page } = app;
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (let size; (size = queue.shift()); ) {
      await app.size(size.w, size.h, size.scale); await app.cdp.send("Emulation.setScrollbarsHidden", { hidden: true });
      for (const name of main) {
        await screen(page, name);
        // The page itself must never scroll sideways or push controls out of the window.
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), frame = page.frames().find((f) => f.url().includes("workspace")), wideFrame = name === "Home" ? 0 : await frame.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const file = `${size.name} ${name}.png`, shot = (await app.cdp.send("Page.captureScreenshot", { format: "png" })).data;
        fs.writeFileSync(path.join(out, file), Buffer.from(shot, "base64"));
        rows.push({ file, wide: Math.max(wide, wideFrame) });
      }
    }
    await app.close();
  }));
  const browser = await require("playwright").chromium.launch(), page = await browser.newPage(); let bad = 0;
  for (const r of rows.sort((a, b) => a.file.localeCompare(b.file))) {
    const [a, b] = [approved, out].map((d) => "data:image/png;base64," + fs.readFileSync(path.join(d, r.file)).toString("base64"));
    r.diff = await page.evaluate(async ([a, b]) => {
      const load = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; }, [x, y] = [await load(a), await load(b)], w = 360, h = Math.round((w * x.height) / x.width), px = (i) => { const c = new OffscreenCanvas(w, h).getContext("2d"); c.drawImage(i, 0, 0, w, h); return c.getImageData(0, 0, w, h).data; };
      if (x.width !== y.width || x.height !== y.height) return 1;
      const p = px(x), q = px(y); let n = 0, all = 0;
      for (let i = 0; i < p.length; i += 4) { const X = (i / 4) % w, Y = Math.floor(i / 4 / w); if (Y < h * 0.07 && X > w * 0.38 && X < w * 0.62) continue; all++; if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 60) n++; }
      return n / all;
    }, [a, b]);
    const fail = r.diff > LIMIT || r.wide > 0; if (fail) bad++;
    if (fail || process.env.ALL) console.log(fail ? "CHECK" : "ok   ", r.file, (r.diff * 100).toFixed(1) + "%", r.wide > 0 ? "sideways scroll " + r.wide + "px" : "");
  }
  await browser.close(); console.log(`${rows.length} screens compared, ${bad} to check, average difference ${((rows.reduce((n, r) => n + r.diff, 0) / rows.length) * 100).toFixed(1)}%`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
