// The approved preview's sample workspace, created through the real service layer. Tests only; never packaged.
const fs = require("node:fs"), path = require("node:path"), fake = require("./fake-provider.cjs");
const { Store } = require("../app/store.cjs"), { Core } = require("../app/core.cjs"), clock = require("../app/clock.cjs");

// The provider address is a process-wide setting, so workspaces are filled one at a time.
let turn = Promise.resolve();
module.exports = (dir) => (turn = turn.catch(() => {}).then(() => fill(dir)));
async function fill(dir) {
  const provider = await fake();
  process.env.ZOKE_PROVIDER_URL = provider.url;
  const store = new Store(dir), core = new Core({ store, dir, vault: { available: () => true, encrypt: (t) => t, decrypt: (t) => t } });
  const lib = () => core.library(), one = (kind, name) => lib()[kind].find((x) => x.name === name), save = (kind, item) => core.call("saveItem", { kind, item });
  const pic = (n, name) => { const f = path.join(dir, name); fs.copyFileSync(path.join(__dirname, "../ui/assets", n + ".jpg"), f); const id = core.addFiles([f]).added[0]; fs.rmSync(f); return id; };
  const ridge = pic(0, "Ridge.jpg"), valley = pic(0, "Valley.jpg");
  save("Resources", { ...core.item("Resources", ridge), detail: "Wild North cover" }); save("Resources", { ...core.item("Resources", valley), detail: "Alternate cover" });
  const notes = save("Resources", { name: "Travel brief", detail: "Keep the summit visible and allow room for the title." }).id;
  const crop = one("Skills", "Check a draft"); save("Skills", { ...crop, name: "Check a cover crop", detail: "Compare title clearance at a narrow width." });
  for (const [name, detail] of [["Pip", "Chief"], ["Luna", "Designer"], ["Kit", "Writer"], ["Moss", "Researcher"]]) save("Agents", { ...one("Agents", name), detail });
  const a = Object.fromEntries(lib().Agents.map((x) => [x.name, x.id]));
  const field = save("Teams", { ...one("Teams", "Studio"), name: "Field team", detail: "Cover production", Agents: [a.Pip, a.Luna, a.Kit, a.Moss] }).id, editors = save("Teams", { ...one("Teams", "Editorial"), name: "Editorial" }).id;
  const wild = save("Projects", { ...one("Projects", "First project"), name: "Wild North", detail: "Choose a cover that keeps the summit visible behind the guide title.", Teams: [field], Resources: [ridge, valley] }).id;
  const season = save("Projects", { name: "Off Season", detail: "Settle on a six-word headline for the winter running campaign.", Teams: [editors, field], Resources: [notes] }).id;
  const night = save("Projects", { name: "Night Shift", detail: "Check that viewers have time to read the final title before the film ends.", Teams: [field], Resources: [] }).id;
  store.tx(() => [[wild, 0], [season, 2], [night, 9]].forEach(([id, art]) => store.put("Projects", id, { ...core.item("Projects", id), art })));
  for (const [project, name] of [[wild, "Luna"], [season, "Kit"], [night, "Moss"]]) core.call("lead", { project, agent: a[name] });
  await core.call("connect", { provider: "anthropic", key: "test-key" });
  const ids = [];
  for (const [project, name, prompt, out] of [[night, "Moss", "Final cut ready", "The end title stays up for three seconds. That is long enough to read it twice."], [season, "Kit", "Headline revised", "Made for the miles nobody sees."], [wild, "Luna", "Two covers ready", "Ridge leaves room above the summit for the title. Valley cuts off the peak."]]) {
    provider.mode.text = out;
    const id = await core.call("send", { prompt, project, recipient: a[name], files: [], tool: "Think", model: "Auto", effort: "Medium" });
    for (let i = 0; i < 200 && store.get("run", id).stage < 2; i++) await new Promise((r) => setTimeout(r, 20));
    if (store.get("run", id).stage !== 2) throw Error("fixture run did not finish: " + JSON.stringify(store.get("run", id).error));
    ids.push(id);
  }
  const today = clock.localDay(Date.now(), clock.zone()), on = (n) => clock.addDays(today, n);
  const plan = (due, time, event, delivery, steps, marks) => ({ due: on(due), slot: { day: today, time }, event, delivery, steps: steps.map((title, i) => ({ title, done: i === 0 && event !== "Copy check" })), marks });
  core.call("board", { doc: { projects: {
    [wild]: plan(2, "09:30", "Cover review", "Printer handoff", ["Check print margins", "Export the print PDF"], [{ day: today, title: "Check print margins", step: 0 }, { day: on(1), t: "09:00", title: "Printer call", meeting: true, owner: a.Luna }]),
    [season]: plan(4, "12:00", "Copy check", "Campaign launch", ["Verify landing page links", "Queue launch copy"], [{ day: on(2), title: "Verify landing page links", step: 0 }]),
    [night]: plan(6, "16:30", "Final screening", "Film premiere", ["Check final credits", "Export screening master"], [{ day: on(4), title: "Check final credits", step: 0 }]),
  } } });
  core.call("prefs", { change: { project: wild, recipient: a.Pip, name: "Eve North" } });
  core.call("disconnect", { provider: "anthropic" });
  core.stop(); store.close(); await provider.close();
  delete process.env.ZOKE_PROVIDER_URL;
  return { wild, season, night, ...a, runs: ids };
}
