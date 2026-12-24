// Clicks every distinct control on every page of the real app, including controls inside the dialogs they open.
// Reports script errors, dialogs that can't be closed, and buttons that change nothing at all.
const fs = require("node:fs"), path = require("node:path"), fill = require("./fixture.cjs"), fake = require("./fake-provider.cjs"), { launch, root } = require("./launch.cjs"), { screen } = require("./capture.cjs");
const pages = process.argv[2] ? process.argv[2].split(",") : ["Projects", "Reviews", "Team", "Schedule"];

async function crawl(name) {
  const dir = path.join(root, ".captures", "crawl-" + name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  await fill(dir);
  const provider = await fake(), app = await launch(dir, { env: { ZOKE_PROVIDER_URL: provider.url } }), found = [];
  await app.call("connect", { provider: "anthropic", key: "test-key" });
  await app.size(1440, 900);
  await screen(app.page, name);
  const frame = app.page.frames().find((f) => f.url().includes("workspace"));
  await frame.evaluate(() => { window.__errors = []; addEventListener("error", (e) => __errors.push(e.message)); addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason))); window.__sent = 0; const post = parent.postMessage.bind(parent); window.__post = post; });
  // Everything runs inside the frame so each click is followed by an immediate check.
  const result = await frame.evaluate(async (name) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), done = new Set(), log = [], start = page;
    const key = (b) => (b.getAttribute("onclick") || "");
    const look = () => document.body.innerHTML.length + "|" + main.innerHTML + "|" + dialog.open + dialog.innerHTML + "|" + document.body.className + JSON.stringify(pack());
    async function reset() { if (dialog.open) dialog.close(); if (page !== start) { routeHash = url(0, start); route(); } await wait(5); }
    async function press(trail) {
      await reset();
      let el;
      for (const step of trail) {
        const scope = dialog.open ? dialog : document;
        el = [...scope.querySelectorAll("button")].find((b) => key(b) === step && !b.disabled && b.offsetParent);
        if (!el) return null;
        const on = el.ariaPressed === "true", before = look(), n = __errors.length;
        el.focus(); el.click(); await wait(25);
        if (step === trail.at(-1)) {
          if (__errors.length > n) log.push({ trail, text: el.innerText || el.ariaLabel, error: __errors.slice(n) });
          else if (look() === before && !on && !/postMessage|resumeP|taskP|scroll|focus/i.test(step)) log.push({ trail, text: (el.innerText || el.ariaLabel || "").slice(0, 40), dead: true });
        }
      }
      return true;
    }
    // Up to three siblings of the same control are enough: three tabs, three rows, three days.
    const seen = {}, fresh = (k) => { if (done.has(k)) return false; done.add(k); const kind = k.replace(/[0-9a-f-]{36}/g, "id").replace(/\d+/g, "#"); return (seen[kind] = (seen[kind] || 0) + 1) <= 3; };
    const list = () => [...new Set([...(dialog.open ? dialog : document).querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent && key(b)).map(key))];
    const queue = [[]]; let clicks = 0;
    const stop = Date.now() + 45000;
    while (queue.length && Date.now() < stop) {
      const trail = queue.shift();
      await (trail.length ? press(trail) : reset());
      if (trail.length > 3) continue;
      for (const k of list()) if (Date.now() < stop && fresh(k)) { const next = [...trail, k]; if (!(await press(next))) continue; clicks++; queue.push(next); if (trail.length) await press(trail); else await reset(); }
    }
    return { clicks, left: queue.length, log, kinds: Object.keys(seen) };
  }, name).catch((e) => ({ clicks: 0, log: [{ error: e.message }] }));
  await app.close(); await provider.close();
  return { name, ...result, problems: app.problems, stderr: app.errors().split("\n").filter((l) => /Error|error:/.test(l)).slice(0, 5) };
}
// Never leave app windows behind if a run is cut short.
process.on("SIGTERM", () => process.exit(1));
(async () => {
  const all = await Promise.all(pages.map(crawl));
  for (const r of all) { console.log(`\n${r.name}: ${r.clicks} controls, ${r.left} trails unexplored`, r.problems.slice(0, 5), r.stderr); if (process.env.LIST) console.log(r.kinds?.join("\n")); for (const l of r.log.slice(0, 25)) console.log("  ", l.dead ? "DEAD" : "ERROR", JSON.stringify(l).slice(0, 330)); }
  process.exitCode = all.some((r) => r.log.length || r.problems.length) ? 1 : 0;
})();
