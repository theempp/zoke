// Connects the workspace pages to the app. load() fills the page from saved data, pack() turns the board
// back into records keyed by ID, and ask() requests a change. The parent window decides what is allowed.
let S = null, kept = "", soon = 0, calls = 0;
const waiting = {}, typingT = {};
const clean = (v) => esc(v ?? ""), plain = (v) => String(v).replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
const excerpt = (v, n) => { const t = String(v || "").replace(/[#*_`>|]/g, "").replace(/\s+/g, " ").trim(); return clean(t.length > n ? t.slice(0, n) + "…" : t); };
const me = () => clean((S?.prefs.name || "You").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase());
const resName = (id) => clean(S.data.Resources.find((r) => r.id === id)?.name || "Removed file");
function agoText(at, clock) {
  if (!at) return "";
  const m = Math.floor((Date.now() - at) / 60000), d = new Date(at);
  if (clock) return (m < 1440 ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " ") + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return m < 1 ? "Just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
function ask(method, args) {
  return new Promise((done) => { const n = ++calls; waiting[n] = done; parent.postMessage({ kind: "call", n, method, args }, "*"); });
}

function load(data) {
  const first = !S, doc = first ? data.board || {} : pack();
  S = data;
  const people = data.data.Agents, folders = data.data.Projects, was = today;
  today = dnum(data.today);
  agentIds = people.map((a) => a.id); names = people.map((a) => clean(a.name)); roles = people.map((a) => clean(a.detail || "Agent"));
  skillsA = people.map((a) => a.Skills.map((id) => clean(data.data.Skills.find((x) => x.id === id)?.name)).filter(Boolean).join(", "));
  projectIds = slugs = folders.map((p) => p.id); projects = folders.map((p) => clean(p.name)); briefs = folders.map((p) => clean(p.detail)); ids = folders.map((_, i) => i); arts = folders.map((p) => p.art ?? 12);
  const who = (id) => agentIds.indexOf(id), where = (id) => projectIds.indexOf(id);
  leads = folders.map((p) => Math.max(0, who(data.leads[p.id]))); accessP = folders.map((p) => data.access[p.id].map(who).filter((i) => i >= 0));
  filesP = folders.map((p, j) => data.data.Resources.filter((r) => p.Resources.includes(r.id)).map((r) => ({ id: r.id, j, name: clean(r.name), detail: clean(r.detail), mime: r.file?.mime, url: r.file ? "files/" + r.id : "" })));
  files = filesP.map((list) => list.map((f) => f.name).join(" + ") || "No files yet");
  drafts = folders.map((p) => data.runs.find((r) => r.project === p.id && (r.stage >= 2 || r.changes)) || null);
  status = drafts.map((r) => (r ? clean(r.title) : "No draft yet")); findings = drafts.map((r) => excerpt(r?.output, 320)); ago = drafts.map((r) => agoText(r?.updated));
  Object.assign(s, {
    lookT: people.map((a) => a.portrait), leaderT: who(data.prefs.coordinator), accepted: drafts.map((r) => r?.stage === 3), revision: drafts.map((r) => (r && r.stage < 2 ? clean(r.changes.note) : "")),
    past: drafts.map((r) => (r?.stage === 3 ? [1] : [])), approvedFile: drafts.map((r) => (r?.stage === 3 ? clean(r.title) : "")), unread: drafts.map((r) => !!r?.unread),
    groupsT: data.data.Teams.map((t) => ({ id: "g" + t.id, team: t.id, name: clean(t.name), members: t.Agents.map(who).filter((i) => i >= 0) })),
    jobs: Object.fromEntries(data.runs.filter((r) => r.stage < 2 && where(r.project) >= 0).map((r) => [r.id, { id: r.id, q: clean(r.title), j: where(r.project), w: Math.max(0, who(r.agents[0])), phase: phaseOf(r), status: r.paused || r.error ? 1 : 0 }])),
  });
  plans = data.schedule.filter((e) => e.status !== "Cancelled" && where(e.project) >= 0).map((e) => ({ id: e.id, d: dnum(e.day), t: e.time, j: where(e.project), w: Math.max(0, who(data.data.Teams.find((t) => t.id === e.recipient)?.Agents[0] || e.recipient)), title: clean(e.prompt.slice(0, 90)) + (e.status === "Missed" || e.status === "Failed" ? " · " + e.status : ""), status: e.status }));

  const board = folders.map((p) => doc.projects?.[p.id] || {});
  s.due = board.map((b) => (b.due ? dnum(b.due) : today + 6)); s.slots = board.map((b, j) => (b.slot ? { d: dnum(b.slot.day), t: b.slot.time } : { d: s.due[j], t: "16:30" }));
  events = board.map((b) => clean(b.event || "Draft review")); delivery = board.map((b) => clean(b.delivery || "Project handoff"));
  stepsP = board.map((b) => (b.steps || []).map((x) => clean(x.title))); s.checks = board.map((b) => (b.steps || []).map((x) => !!x.done)); s.ownersT = board.map((b, j) => (b.steps || []).map((x) => (who(x.owner) < 0 ? leads[j] : who(x.owner))));
  const mark = (m, j) => ({ title: clean(m.title), j, d: dnum(m.day), ...(m.t && { t: m.t }), owner: who(m.owner) < 0 ? undefined : who(m.owner), ...(m.meeting && { meeting: true }), ...(m.step != null && { step: m.step }), done: !!m.done });
  s.marks = board.flatMap((b, j) => (b.marks || []).map((m) => mark(m, j)));
  s.priority = board.map((b) => b.priority || 0); s.meetingT = board.map((b) => !!b.going);
  // A pin belongs to the exact draft it was placed on.
  s.annotations = board.map((b, j) => (b.pins || []).filter((p) => p.run === drafts[j]?.id && p.sha === drafts[j]?.sha256).map((p) => ({ ...p, text: clean(p.text) })));
  s.viewQ = ids.map((j) => s.viewQ[j] || 0);
  s.notes = ids.map((j) => (data.rooms["project:" + projectIds[j]] || []).filter((m) => m.author !== "system").map((m) => (m.author === "you" ? "" : (names[who(m.author)] || "Teammate") + ": ") + clean(m.text)));
  s.binS = (doc.bin || []).filter((m) => where(m.project) >= 0).map((m) => ({ ...mark(m, where(m.project)), t: m.t || "15:00", meeting: !!m.meeting, owner: Math.max(0, who(m.owner)) }));
  s.logsT = (doc.teamLog || []).filter((a) => who(a.agent) >= 0).map((a) => ({ w: who(a.agent), text: a.text, at: a.at }));
  s.logQ = (doc.reviewLog || []).filter((a) => where(a.project) >= 0).map((a) => ({ j: where(a.project), title: a.title, detail: a.detail, at: a.at }));
  const fromKey = (k) => (k === "all" || k[0] === "g" ? k : k[0] === "p" ? (where(k.slice(2)) < 0 ? "" : "p" + where(k.slice(2))) : who(k.slice(3)) < 0 ? "" : "dm" + who(k.slice(3)));
  const rooms = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [fromKey(k), v]).filter(([k]) => k));
  s.savedT = rooms(doc.pinned); s.draftsT = rooms(doc.unsent); s.heartsT = doc.likes || {}; s.rx = doc.reactions || {}; s.order = doc.order || 0;
  if (first) { dark = !!doc.dark; s.day = s.dayPick = s.dayQ = today; s.focusP = 0; }
  else if (was !== today && s.dayPick === was) s.day = s.dayPick = s.dayQ = today;
  for (const k of ["focusP", "projectS", "tab"]) if (!(s[k] < projects.length)) s[k] = 0;
  for (const k of ["agentS", "focusT"]) if (!(s[k] < names.length)) s[k] = 0;
  if (s.solo >= projects.length) s.solo = -1;
  if (s.whoQ >= projects.length) s.whoQ = -1;
  if (first) setWeek(s.dayPick);
  s.pick = s.pick.filter((j) => drafts[j]?.stage === 2);
}
const phaseOf = (r) => (r.error ? "Needs attention" : r.paused ? "Paused" : ["Queued", "Running", "Review", "Approved"][r.stage]);

function pack() {
  const roomKey = (k) => (k === "all" || k[0] === "g" ? k : k.startsWith("dm") ? "dm:" + agentIds[+k.slice(2)] : "p:" + projectIds[+k.slice(1)]);
  const rooms = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v).map(([k, v]) => [roomKey(k), v]));
  const mark = (m) => ({ title: plain(m.title), day: iso(m.d), t: m.t, owner: agentIds[m.owner], meeting: m.meeting || undefined, step: m.step, done: m.done || undefined });
  return {
    projects: Object.fromEntries(ids.map((j) => [projectIds[j], {
      due: iso(s.due[j]), slot: { day: iso(s.slots[j].d), time: s.slots[j].t }, event: plain(events[j]), delivery: plain(delivery[j]),
      steps: stepsP[j].map((title, k) => ({ title: plain(title), done: s.checks[j][k], owner: agentIds[s.ownersT[j][k]] })), marks: s.marks.filter((m) => m.j === j).map(mark),
      priority: s.priority[j], going: s.meetingT[j], pins: s.annotations[j].map((p) => ({ ...p, text: plain(p.text) })),
    }])),
    bin: s.binS.map((m) => ({ ...mark(m), project: projectIds[m.j] })), teamLog: s.logsT.map((a) => ({ agent: agentIds[a.w], text: plain(a.text), at: a.at })), reviewLog: s.logQ.map((a) => ({ project: projectIds[a.j], title: plain(a.title), detail: plain(a.detail), at: a.at })),
    pinned: rooms(s.savedT), unsent: rooms(s.draftsT), likes: s.heartsT, reactions: s.rx, order: s.order, dark,
  };
}
function keep() {
  if (!S) return;
  const doc = pack(), text = JSON.stringify(doc);
  if (text !== kept) { kept = text; ask("board", { doc }); }
}
function keepSoon() { clearTimeout(soon); soon = setTimeout(keep, 250); }
dialog.addEventListener("close", keep);

// New data can arrive while someone is typing or dragging, so focus, caret and scroll are put back.
let held = null;
function refresh(data) {
  if (dragP?.active) { held = data; return; }
  const el = document.activeElement, id = el?.id, act = el?.getAttribute?.("onclick"), at = el?.selectionStart, y = scrollY, log = $("#timelineT"), low = log && log.scrollHeight - log.scrollTop - log.clientHeight < 60, top = log?.scrollTop;
  load(data);
  if (page) render();
  scrollTo(0, y);
  if ($("#timelineT") && !low) $("#timelineT").scrollTop = top; else if ($("#timelineT")) $("#timelineT").scrollTop = 1e9;
  if (!dialog.open) {
    const again = id ? document.getElementById(id) : act && [...main.querySelectorAll("button")].find((b) => b.getAttribute("onclick") === act);
    again?.focus({ preventScroll: true });
    if (again && at != null) again.setSelectionRange?.(at, at);
  } else if ($("#note")) thread(threadJ);
}
main.addEventListener("pointerup", () => { if (held) { const data = held; held = null; setTimeout(() => refresh(data)); } });

window.addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const m = event.data;
  if (m.kind === "data") { const first = !S; refresh(m.data); if (first) parent.postMessage({ kind: "loaded" }, "*"); }
  if (m.kind === "done") { waiting[m.n]?.(m.error ? undefined : m.value ?? true); delete waiting[m.n]; }
  if (m.kind === "typing") { typingT[m.room] = m.agent; if (page === 3) refresh(S); }
  if (m.kind === "visit" && S && pages.includes(m.name) && page !== pages.indexOf(m.name)) { routeHash = url(0, pages.indexOf(m.name)); route(); }
  if (m.kind === "keep") { clearTimeout(soon); keep(); }
});
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => e.preventDefault());

function quickWork(j) {
  return S.runs.filter((r) => r.project === projectIds[j]).slice(0, 12).map((r) => B(I("message-square") + info(clean(r.title), clean(r.names.owner) + " · " + phaseOf(r)) + I("arrow-right"), "resumeP('" + r.id + "')", "line")).join("");
}
parent.postMessage({ kind: "ready" }, "*");
