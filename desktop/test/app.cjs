// End-to-end checks in the real app window. Set ZOKE_EXE to run them against an installed copy.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { spawn } = require("node:child_process");
const fill = require("./fixture.cjs"), fake = require("./fake-provider.cjs"), { launch, wait, root } = require("./launch.cjs"), { screen } = require("./capture.cjs");
require("node:events").setMaxListeners(0, process);
const exe = process.env.ZOKE_EXE, only = process.argv[2];

async function space(name, filled) {
  const dir = path.join(root, ".captures", "app-" + name);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ids = filled ? await fill(dir) : null, provider = await fake();
  const open = async () => { const app = await launch(dir, { exe, env: { ZOKE_PROVIDER_URL: provider.url } }); await app.size(1440, 900); app.snap = async () => (await app.call("snapshot")).value; app.until = (f, label) => wait(async () => f(await app.snap()), 10000, label); return app; };
  return { dir, ids, provider, open };
}

const checks = {
  async "first run, provider setup and a full run"() {
    const { provider, open, dir } = await space("first"), app = await open(), { page } = app;
    let s = await app.snap();
    assert.equal(s.runs.length, 0); assert.equal(s.data.Projects.length, 1); assert.equal(s.data.Agents.length, 4);
    assert.ok(!JSON.stringify(s).includes("Wild North"), "no sample content ships");
    // Nothing pretends to work without a provider.
    await page.getByLabel("Your prompt").fill("Write a tagline"); await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByText("Connect a provider in Settings to start.").first().waitFor();
    await page.getByRole("button", { name: "Open Settings" }).first().click();
    await page.getByLabel("Anthropic API key").fill("wrong"); await page.getByRole("button", { name: "Connect" }).first().click();
    await wait(async () => /key/i.test(await page.locator(".toast").innerText()), 8000, "a clear message about the wrong key");
    provider.mode.delay = 120; provider.mode.text = "One two three four five six seven eight nine ten eleven twelve.";
    await page.getByLabel("Anthropic API key").fill("test-key"); await page.getByRole("button", { name: "Connect" }).first().click();
    await page.getByText("Connected", { exact: true }).waitFor();
    // The waiting run starts by itself and streams.
    await screen(page, "Home");
    await page.locator(".answer", { hasText: "One two" }).waitFor();
    assert.equal((await app.snap()).runs[0].stage, 1, "text appears while it is still running");
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    s = await app.until((x) => x.runs[0].paused && x, "pause"); assert.equal(s.runs[0].stage, 1);
    provider.mode.delay = 0;
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await app.until((x) => x.runs[0].stage === 2, "a finished draft");
    await page.getByRole("button", { name: /Open run/ }).first().click();
    await page.getByLabel("Draft", { exact: true }).getByText("twelve").waitFor();
    await page.getByRole("button", { name: "Approve draft" }).click(); await app.until((x) => x.runs[0].stage === 3, "approval");
    await page.getByRole("button", { name: "Undo approval" }).click(); await app.until((x) => x.runs[0].stage === 2, "undo");
    provider.mode.text = "";
    await page.getByRole("button", { name: "Request changes" }).click(); await page.getByLabel("What should change?").fill("Shorter"); await page.getByRole("button", { name: "Send request" }).click();
    s = await app.until((x) => x.runs[0].stage === 2 && x.runs[0].previous && x, "a revised draft"); assert.match(s.runs[0].output, /Revised as asked/);
    // Failure is shown and can be retried.
    provider.mode.next = "limit"; await screen(page, "Home");
    await page.getByLabel("Your prompt").fill("Second"); await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.locator(".runnote").first().waitFor(); await app.until((x) => x.runs[0].error, "a visible failure");
    provider.mode.next = "ok"; await page.getByRole("button", { name: "Try again", exact: true }).click(); await app.until((x) => x.runs[0].stage === 2, "recovery");
    // Delete asks first.
    await page.getByRole("button", { name: /Open run/ }).last().click(); await page.getByRole("button", { name: "Delete run" }).click();
    assert.equal((await app.snap()).runs.length, 2); await page.getByRole("dialog").getByRole("button", { name: "Delete run" }).click(); await app.until((x) => x.runs.length === 1, "deletion");
    // Unsent text, settings and window size survive a restart. The key isn't readable on disk.
    await screen(page, "Home"); await page.getByLabel("Your prompt").fill("Half finished thought");
    await app.close();
    assert.equal(fs.readdirSync(dir).filter((f) => f.startsWith("zoke.sqlite")).some((f) => fs.readFileSync(path.join(dir, f)).includes("test-key")), false);
    const again = await open(); assert.equal(await again.page.getByLabel("Your prompt").inputValue(), "Half finished thought");
    assert.equal((await again.snap()).providers.anthropic, true);
    await again.close(); provider.close(); return [app, again];
  },
  async "projects, teams, files and access"() {
    const { open, provider, dir } = await space("library", true), app = await open(), { page } = app;
    await screen(page, "Project folders"); await page.getByRole("button", { name: "New project" }).click();
    const form = page.locator("form.editor"); await form.getByRole("textbox").first().fill("Spring launch"); await form.getByRole("textbox").nth(1).fill("Plan the launch"); await form.getByLabel("Editorial").check(); await form.getByRole("button", { name: /Save/ }).click();
    let s = await app.until((x) => x.data.Projects.some((p) => p.name === "Spring launch") && x, "the new project");
    const project = s.data.Projects.find((p) => p.name === "Spring launch"), name = (id) => s.data.Agents.find((a) => a.id === id).name;
    assert.deepEqual(s.access[project.id].map(name).sort(), ["Kit", "Moss"], "a project only opens to its teams");
    const pip = s.data.Agents.find((a) => a.name === "Pip").id, refused = await app.call("send", { prompt: "Hi", project: project.id, recipient: pip, files: [] });
    assert.equal(refused.ok, false); assert.match(refused.error.message, /isn't on this project's team/);
    // A dropped file becomes a real resource.
    const file = path.join(dir, "Notes for launch.txt"); fs.writeFileSync(file, "Doors open at nine.");
    await screen(page, "Resources"); assert.equal((await app.call("backups")).ok, true);
    const cdp = await app.browser.contexts()[0].newCDPSession(page), data = { items: [], files: [file], dragOperationsMask: 1 };
    for (const type of ["dragEnter", "dragOver", "drop"]) await cdp.send("Input.dispatchDragEvent", { type, x: 700, y: 600, data });
    s = await app.until((x) => x.data.Resources.some((r) => r.name === "Notes for launch.txt") && x, "the dropped file");
    await page.getByText("Notes for launch.txt").first().click(); await page.getByRole("button", { name: "Delete", exact: true }).click(); await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await app.until((x) => !x.data.Resources.some((r) => r.name === "Notes for launch.txt"), "file deletion");
    await app.close(); provider.close(); return [app];
  },
  async "reviews, milestones, team chat and schedule"() {
    const { open, provider, ids } = await space("workspace", true); let app = await open(); const { page, frame } = app;
    await app.call("connect", { provider: "anthropic", key: "test-key" });
    const run = async (id) => (await app.snap()).runs.find((r) => r.id === id), board = async () => (await app.snap()).board.projects[ids.wild];
    await screen(page, "Reviews");
    await frame.getByRole("button", { name: "Approve draft" }).click(); await app.until((x) => x.runs.find((r) => r.id === ids.runs[2]).stage === 3, "approval from Reviews");
    await frame.locator(".sheet", { hasText: "Headline revised" }).first().getByText("Headline revised").first().click();
    await frame.locator(".inspectorQ").getByRole("button", { name: "Request changes" }).click(); await frame.locator("#revisionR").fill("Six words"); await frame.locator(".confirmR").click();
    await app.until((x) => { const r = x.runs.find((y) => y.id === ids.runs[1]); return r.previous && r.stage === 2; }, "a revised draft"); assert.ok((await app.snap()).decisions.length >= 2);
    // Injected markup stays text everywhere it is shown.
    const nasty = '<img src=x onerror="parent.postMessage({kind:\'open\',screen:\'Runs\'},\'*\')">';
    await screen(page, "Projects"); await frame.getByRole("button", { name: "Milestone", exact: true }).click(); await frame.locator("#milestoneName").fill(nasty.slice(0, 64)); await frame.locator("dialog .saveMark").click();
    await wait(async () => (await board()).marks.some((m) => m.title.startsWith("<img")), 8000, "the milestone");
    await app.call("saveItem", { kind: "Projects", item: { ...(await app.snap()).data.Projects.find((p) => p.id === ids.night), name: nasty.slice(0, 80), detail: nasty } });
    for (const p of ["Projects", "Reviews", "Team", "Schedule"]) { await screen(page, p); await page.waitForTimeout(150); assert.equal(await frame.locator("img[src=x]").count(), 0, "markup ran on " + p); }
    // Team: chat gets a real reply; a group and an agent are saved.
    await screen(page, "Team"); provider.mode.text = "On it."; await frame.locator("#messageT").fill("Can you check the margins?"); await frame.locator(".sendT").click();
    await app.until((x) => x.rooms.all?.some((m) => m.text === "On it." && m.author !== "you"), "a reply"); await frame.getByText("On it.").first().waitFor();
    await frame.getByRole("button", { name: "New group" }).click(); await frame.locator("#groupNameT").fill("Launch crew"); await frame.locator(".groupMemberT0").click(); await frame.locator(".groupMemberT1").click(); await frame.locator("#groupBriefT").fill("Hello"); await frame.locator(".createGroupT").click();
    const team = await app.until((x) => x.data.Teams.find((t) => t.name === "Launch crew"), "the group"); await app.until((x) => x.rooms["team:" + team.id]?.length >= 2, "the group reply");
    // Schedule: an agent run is saved, runs on demand, can be cancelled and restored.
    await screen(page, "Schedule"); await frame.getByRole("button", { name: "New event" }).click(); await frame.locator("#titleS").fill("Weekly summary"); await frame.locator("#kindS").selectOption("4");
    await frame.locator("#planQ").fill("Weekly summary"); await frame.locator("#planT").fill("23:59"); await frame.locator("#planR").selectOption({ label: "Weekly" }); await frame.locator("dialog").getByRole("button", { name: "Schedule", exact: true }).click();
    const plan = await app.until((x) => x.schedule.find((e) => e.prompt === "Weekly summary"), "the scheduled run"); assert.equal(plan.repeat, "Weekly");
    const openPlan = () => frame.getByText("Weekly summary").first().click();
    await openPlan(); await frame.getByRole("button", { name: "Run now" }).click(); await app.until((x) => x.runs.some((r) => r.prompt === "Weekly summary" && r.stage === 2), "the run it started");
    await openPlan(); await frame.getByText("History", { exact: true }).waitFor(); await frame.getByRole("button", { name: "Cancel run" }).click(); await app.until((x) => x.schedule.find((e) => e.id === plan.id).status === "Cancelled", "cancellation");
    await frame.getByRole("button", { name: /^Restore/ }).click(); await frame.locator("dialog").getByText("Weekly summary").click(); await app.until((x) => x.schedule.find((e) => e.id === plan.id).status === "Planned", "restoring");
    await frame.locator(".theme").click(); await wait(async () => (await app.snap()).board.dark, 8000, "dark mode");
    const before = await app.snap(); await app.close();
    const again = await open(), after = await again.snap();
    for (const k of ["board", "rooms", "schedule", "data", "decisions"]) assert.deepEqual(after[k], before[k], k + " survives a restart");
    assert.equal(after.runs.length, before.runs.length); await again.close(); provider.close(); return [app, again];
  },
  async "backup and restore"() {
    const { open, provider, dir } = await space("backup"), app = await open(), { page } = app, names = (s) => s.data.Projects.map((p) => p.name).sort();
    await app.call("saveItem", { kind: "Projects", item: { name: "In the backup", detail: "" } });
    await screen(page, "Settings"); await page.getByRole("button", { name: "Back up now" }).click(); await page.getByText("Backup saved").waitFor();
    await app.call("saveItem", { kind: "Projects", item: { name: "Made later", detail: "" } });
    const newest = (await app.call("backups")).value.sort((a, b) => b.at - a.at)[0], opened = () => fs.readFileSync(path.join(dir, "zoke.log"), "utf8").split("workspace-open").length;
    const before = opened(); app.call("restore", { name: newest.name }).catch(() => {});
    await app.exited; await wait(() => opened() > before, 20000, "Zoke to reopen itself");
    // The restarted copy still holds this folder, so ask it to close through its own window.
    const port = fs.readFileSync(path.join(dir, "DevToolsActivePort"), "utf8").split("\n")[0], browser = await require("playwright").chromium.connectOverCDP("http://127.0.0.1:" + port), next = browser.contexts()[0].pages()[0];
    const s = (await next.evaluate(() => window.zoke.call("snapshot", {}))).value; assert.deepEqual(names(s), ["First project", "In the backup"]);
    assert.ok((await next.evaluate(() => window.zoke.call("backups", {}))).value.length >= 2, "the replaced data was backed up first");
    await next.getByRole("button", { name: "Close", exact: true }).click({ noWaitAfter: true }).catch(() => {}); provider.close(); return [app];
  },
  async "isolation and single instance"() {
    const { open, provider, dir } = await space("secure", true), app = await open(), { page } = app;
    await screen(page, "Projects");
    const frame = page.frames().find((f) => f.url().includes("workspace"));
    const inside = await frame.evaluate(async () => { const no = async (f) => { try { await f(); return "allowed"; } catch { return "blocked"; } }; return { bridge: typeof window.zoke, origin, parent: await no(() => parent.document.title), net: await no(() => fetch("https://example.com")), store: await no(() => localStorage.length), node: typeof require }; });
    assert.deepEqual(inside, { bridge: "undefined", origin: "null", parent: "blocked", net: "blocked", store: "blocked", node: "undefined" });
    const outside = await page.evaluate(async () => { const no = async (f) => { try { await f(); return "allowed"; } catch { return "blocked"; } }; return { net: await no(() => fetch("https://example.com")), code: (() => { const s = document.createElement("script"); s.textContent = "window.ran = 1"; document.head.append(s); return window.ran ? "allowed" : "blocked"; })(), node: typeof require, up: (await fetch("zoke://app/../main.cjs").catch(() => ({ status: 404 }))).status, open: window.open("https://example.com") }; });
    assert.equal(outside.net, "blocked"); assert.equal(outside.code, "blocked"); assert.equal(outside.node, "undefined"); assert.equal(outside.open, null); assert.notEqual(outside.up, 200);
    assert.equal((await app.call("constructor")).ok, false); assert.equal((await app.call("__proto__")).ok, false); assert.equal((await app.call("restore", { name: "../../x" })).ok, false);
    // Deleting settings, keys or runs isn't available to the workspace frame.
    await frame.evaluate(() => parent.postMessage({ kind: "call", n: 1, method: "deleteRun", args: {} }, "*"));
    const second = spawn(exe || require("electron"), [...(exe ? [] : [root]), "--user-data-dir=" + dir], { stdio: "ignore" });
    const code = await Promise.race([new Promise((ok) => second.on("exit", ok)), new Promise((ok) => setTimeout(() => ok("still running"), 8000))]);
    if (code === "still running") second.kill(); assert.notEqual(code, "still running"); assert.ok(await page.title());
    app.problems = app.problems.filter((p) => !/example\.com|Content Security|main\.cjs|404/.test(p));
    const log = fs.readFileSync(path.join(dir, "zoke.log"), "utf8"); assert.doesNotMatch(log, /Wild North|test-key|Ridge/);
    await app.close(); provider.close(); return [app];
  },
};

(async () => {
  const results = await Promise.all(Object.entries(checks).filter(([n]) => !only || n.includes(only)).map(async ([name, run]) => {
    const at = Date.now();
    try { const apps = await run(); const bad = apps.flatMap((a) => a.problems); assert.deepEqual(bad, [], "page errors"); return `ok    ${name} (${((Date.now() - at) / 1000).toFixed(1)} s, ready in ${apps[0].ms} ms)`; }
    catch (e) { process.exitCode = 1; return `FAIL  ${name}\n      ${(e.stack || e.message).split("\n").filter((l) => !l.includes("node_modules")).slice(0, 9).join("\n      ")}`; }
  }));
  console.log(results.join("\n")); process.exit(process.exitCode);
})();
