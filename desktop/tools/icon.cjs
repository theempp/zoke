// Draws the app icon from the approved artwork and wordmark, then packs the PNG sizes into one .ico.
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const root = path.join(__dirname, ".."), b64 = (f) => fs.readFileSync(path.join(root, f)).toString("base64");
const font = b64("node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2"), art = b64("ui/assets/16.jpg");
(async () => {
  const browser = await chromium.launch(), sizes = [16, 24, 32, 48, 64, 128, 256], images = [];
  for (const n of sizes) {
    const page = await browser.newPage({ viewport: { width: n, height: n } });
    await page.setContent(`<style>@font-face{font-family:F1;font-weight:100 900;src:url(data:font/woff2;base64,${font})}body{margin:0}
      div{width:${n}px;height:${n}px;border-radius:22.5%;overflow:hidden;display:grid;place-items:center;background:linear-gradient(180deg,#0a183444,#1b2e4005 40%,#09152766),url(data:image/jpeg;base64,${art}) center/cover}
      span{font:810 ${n * 0.72}px/1 F1;letter-spacing:-.095em;color:#fff;transform:translate(-2%,-7%)}</style><div><span>z.</span></div>`);
    await page.evaluate(() => document.fonts.ready);
    images.push(await page.screenshot({ omitBackground: true }));
    await page.close();
  }
  await browser.close();
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let at = head.length;
  images.forEach((img, i) => { const o = 6 + 16 * i, n = sizes[i] % 256; head[o] = n; head[o + 1] = n; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(img.length, o + 8); head.writeUInt32LE(at, o + 12); at += img.length; });
  fs.writeFileSync(path.join(root, "app/icon.ico"), Buffer.concat([head, ...images]));
  fs.writeFileSync(path.join(root, "app/icon.png"), images.at(-1));
})();
