const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  main = $("main");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let s,
  account,
  page = "Home",
  room = "g0";
const btn = (text, action, cls = "", icon = "") =>
  `<button class="${cls}" type="button" onclick="${action}">${icons[icon] || ""}${text}</button>`;
const round = (icon, title, action) =>
  btn(
    `<span style="position:absolute;clip-path:inset(100%)">${title}</span>`,
    action,
    "circle soft",
    icon,
  );
function face(n = 0, size = 36) {
  const colors = ["#1241b9", "#8950cc", "#dc5423", "#138475", "#b33962"],
    c = colors[n % 5];
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="-25 -25 50 50" fill="${c}">${Array.from({ length: 6 + (n % 4) }, (_, i) => `<ellipse cy="-11" rx="${8 - (n % 3)}" ry="12" transform="rotate(${(i * 360) / (6 + (n % 4))}) rotate(28 0 -11)"/>`).join("")}<circle r="13"/><g fill="white"><ellipse cx="-4" rx="2.1" ry="3.9"/><ellipse cx="4" rx="2.1" ry="3.9"/></g></svg>`;
}
const avatar = (i) =>
  `<span class="avatar" style="background:${["#e0eaff", "#efe5fc", "#ffebda", "#dcf3ef", "#ffe4ef"][s.colors[i] % 5]}">${face(s.colors[i])}</span>`;
const idline = (i) =>
  avatar(i) +
  `<span class="grow"><b>${esc(s.agents[i][0])}</b><small>${esc(s.agents[i][1])}</small></span>`;
const person = (i) =>
  `<div class="row"><button class="person grow" onclick="profile(${i})">${idline(i)}</button>${round("MessageCircle", "Chat with " + esc(s.agents[i][0]), "chat('a" + i + "')")}</div>`;
const roster = () =>
  `<article><div class="row spread"><h3 style="margin:0">My agents</h3>${page === "Home" ? "" : round("Plus", "Add agent", "add()")}</div>${s.agents.map((_, i) => person(i)).join("")}<hr>${btn("New group chat", "group()", "blue tile", "Users")}</article>`;
const meeting = () =>
  s.reminder
    ? `<article><small>Reminder</small><h3>Launch check-in</h3><div class="row line">${icons.CalendarDays} Friday at 10 AM</div>${btn("Open project", "chat('g0')", "", "MessageCircle")}${btn("Dismiss", "dismiss()", "muted")}</article>`
    : "";
function dismiss() {
  commit({ type: "settings", memory: s.memory, reminder: false });
}
const status = () =>
  s.approved ? "Approved" : s.price === null ? "Needs input" : "Review draft";
function feed() {
  return `<article><div class="row">${idline(1)}<b class="tag">${status()}</b></div>
<div class="post"><small>Kite launch</small><h2>Three suppliers for the first drop</h2><p>${s.price === null ? "I compared quotes for 50 shirts. North Mill has the lowest base price, but I still need its shipping cost." : recommend()}</p></div>
<img class="banner" src="${account.base}/thumbnail" alt="Kite shirt samples in ivory, blue and navy">
<div class="row wrap"><a href="${account.base}/attachment" onclick="showMedia(event)">Quote sheet</a><a href="${account.base}/recording" onclick="showMedia(event)">Sample audio</a></div><div class="row spread wrap" style="margin-top:18px">${btn("Thread · " + (s.messages.t || []).length, "chat('t')", "", "MessageCircle")}${btn(s.approved ? "View decision" : "Compare quotes", "review()", "primary", "ArrowRight")}</div></article>
<article><div class="row">${idline(2)}<small>Kite launch</small></div><h2 class="post">First drop schedule</h2><p>Allow two weeks for production and three days to check the fit and photograph each color.</p>${btn("Discuss the plan", "chat('g0')", "soft", "MessageCircle")}</article>`;
}
function go(p) {
  if (p !== "Home") needsAttention = false;
  page = p;
  render();
  window.scrollTo(0, 0);
}
let needsAttention = false;
function filterHome(value) {
  needsAttention = value;
  render();
  $("#home-filter-" + Number(value)).focus();
}
function homeFeed() {
  const pending = s.groups.reduce(
    (count, g) =>
      count + (g.requests || []).filter((r) => r.status === "Pending").length,
    Number(!s.approved) +
      s.groups.filter((g) => g.study?.stage === "paused").length,
  );
  const filter = (value, label) =>
    `<button id="home-filter-${Number(value)}" aria-pressed="${needsAttention === value}" onclick="filterHome(${value})">${label}</button>`;
  const tabs = `<div class="feed-filter" role="group" aria-label="Filter milestones">
    ${filter(false, "All updates")}${filter(true, "Needs you <span>" + pending + "</span>")}
  </div>`;
  const requests = s.groups
    .map((g, i) => {
      if (!g.requests?.some((r) => r.status === "Pending")) return "";
      if (!needsAttention) return requestList(g, i);
      return `<article><h3>${esc(g.name)}</h3>${g.requests
        .map((r, j) =>
          r.status === "Pending"
            ? btn(
                esc(r.title) + " · Pending",
                `reviewAction(${i},${j})`,
                "tile",
                "Clock",
              )
            : "",
        )
        .join("")}</article>`;
    })
    .join("");
  const byline = (agent) =>
    `<div class="row author">${idline(agent)}${btn("Kite launch", "chat('g0')", "project-link", "Folder")}</div>`;
  const label = s.approved
    ? "Approved"
    : s.price === null
      ? "Shipping needed"
      : "Ready for review";
  const thread = s.messages.t?.length || 0;
  const supplier = `<article class="milestone">
    ${byline(1)}
    <h2>Three suppliers for the first drop</h2>
    <p>${s.price === null ? "North Mill has the lowest price per shirt. I need the shipping cost to compare all three quotes for 50 shirts." : recommend()}</p>
    <img class="banner" src="${account.base}/thumbnail" alt="Kite shirt samples in ivory, blue and navy">
    <div class="row evidence">
      <a href="${account.base}/attachment" onclick="showMedia(event)">${icons.FolderOpen}Quote sheet</a>
      <a href="${account.base}/recording" onclick="showMedia(event)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 8v2m3.5-5v8M9 2v14m3.5-10v6M16 8v2"/></svg>Sample audio</a>
      ${btn(thread ? "Thread · " + thread : "Thread", "chat('t')", "", "MessageCircle")}
    </div>
    <div class="row spread decision-bar ${s.approved ? "complete" : ""}">
      <strong>${label}</strong>${btn(s.approved ? "View decision" : "Compare quotes", "review()", "primary", "ArrowRight")}
    </div>
  </article>`;
  const plan = `<article class="milestone">${byline(2)}
    <h2>First drop schedule</h2><p>Allow two weeks for production and three days to check the fit and photograph each color.</p>
    ${btn("Discuss the plan", "chat('g0')", "soft", "MessageCircle")}</article>`;
  const empty = `<article><h2>You’re caught up</h2><p>No decisions are waiting for you.</p>${btn("Show all updates", "filterHome(false)", "blue")}</article>`;
  return (
    tabs +
    (s.drive ? driveUpdates(needsAttention) : "") +
    requests +
    (needsAttention && s.approved ? "" : supplier) +
    (needsAttention ? (pending ? "" : empty) : plan)
  );
}
function render() {
  main.classList.toggle("workspace-home", page === "Home");
  $("header").innerHTML =
    `<a href="index.html" class="logo">${face()}Zoke</a><nav>${Object.entries({
      Home: "House",
      Projects: "Folder",
      Chats: "MessageCircle",
      Agents: "Users",
      Inbox: "Bell",
    })
      .map(([p, k]) => btn(p, "go('" + p + "')", page === p ? "blue" : "", k))
      .join(
        "",
      )}</nav><div class="row"><small id="identity">${account.name}</small><small id="saving" role="status">${outstanding ? "Saving…" : ""}</small>${round("Settings", "Settings", "settings()")}</div>`;
  const body = {
    Home: homeFeed,
    Projects: () =>
      `<article>${btn("Search workspace", "searchWorkspace()", "soft") + btn("New project", "group([],true)", "blue", "Plus")}<hr><h2>Kite launch</h2><p>50 shirts · 3 colors</p><div class="row wrap">${[1, 2, 3].map(avatar).join("")}${btn("Project chat", "chat('g0')", "blue", "MessageCircle")}</div></article>` +
      feed() +
      s.groups
        .slice(1)
        .map((g, i) => (g.project ? groupCard(g, i + 1) : ""))
        .join(""),
    Chats: chats,
    Agents: () => roster() + teams(),
    Inbox: () =>
      (s.drive ? driveUpdates(true) : "") +
      s.groups.map(requestList).join("") +
      `<article><h2>${status()}</h2>${btn("Kite supplier comparison", "review()", "tile", "ChevronRight")}</article>` +
      meeting(),
  }[page]();
  main.innerHTML = `<div class="row spread" style="margin-bottom:22px"><h1 style="margin:0">${page}</h1>${btn("Add agent", "add()", "dark", "Plus")}</div><div class="grid"><section>${body}</section><aside>${page === "Agents" ? help() : page === "Chats" ? directory() : roster()}${page === "Home" ? meeting() : ""}</aside></div>`;
  const box = $(".messages");
  if (box) box.scrollTop = box.scrollHeight;
}
dialog.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const items = [
    ...dialog.querySelectorAll(
      "button,input,select,textarea,a[href],audio[controls]",
    ),
  ].filter((el) => !el.disabled && el.getClientRects().length);
  const first = items[0],
    last = items.at(-1);
  if (first && document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
function modal(title, body, submit, action) {
  if (!dialog.open) {
    const trigger = document.activeElement;
    dialog.onclose = () => {
      if (trigger.isConnected) trigger.focus();
      else $("nav button.blue")?.focus();
    };
  }

  dialog.innerHTML = `<div class="row spread"><h2 style="margin:0">${title}</h2>${round("X", "Close", "dialog.close()")}</div><form>${body}${submit ? '<button style="width:100%;margin-top:15px" class="primary">' + submit + "</button>" : ""}</form>`;
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    if (!action) return;
    const data = new FormData(e.target);
    if (action(data) !== false) {
      dialog.close();
      render();
    }
  };
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector("button").focus();
  dialog.scrollTop = 0;
}
const field = (label, name, value = "") =>
  `<label>${label}<input required pattern=".*\\S.*" maxlength="90" name="${name}" value="${esc(value)}"></label>`;
const check = (name, text, on = false, value = 1) =>
  `<label class="row"><input type="checkbox" name="${name}" value="${value}" ${on ? "checked" : ""}>${text}</label>`;
const ideas = [
  "Compare suppliers for Kite",
  "Plan a product launch",
  "Outline a photography course",
  "Draft a property listing",
];
function add() {
  modal(
    "What should your agent do?",
    ideas
      .map((j, i) => btn(j, `profile(-1,ideas[${i}])`, "tile", "ArrowRight"))
      .join("") + field("Or describe a job", "job"),
    "Continue",
    (d) => {
      profile(-1, d.get("job"));
      return false;
    },
  );
}
function profile(i, job = "") {
  const fresh = i < 0,
    n = fresh ? s.agents.length : i;
  const [name, role, task, source] = fresh
    ? [
        "Nova",
        ["Researcher", "Planner", "Tutor", "Writer"][ideas.indexOf(job)] ||
          "Specialist",
        job,
        false,
      ]
    : s.agents[i];
  modal(
    fresh ? "Create an agent" : "Edit profile",
    `<div class="row" style="margin:15px 0">${[0, 1, 2, 3, 4].map((c) => `<label><input aria-label="Portrait ${c + 1}" type="radio" name="color" value="${c}" ${c === (s.colors[n] ?? n % 5) ? "checked" : ""}>${face(c, 30)}</label>`).join("")}</div>` +
      field("Name", "name", name) +
      (i === 0
        ? "<small>Permanent personal assistant</small>"
        : field("Role", "role", role)) +
      field("Assignment", "task", task) +
      check("source", "Include Kite supplier quotes", source) +
      "<small>Job only unless selected. No connected apps or external actions.</small>",
    fresh ? "Create agent" : "Save profile",
    (d) => {
      if (fresh) page = "Agents";
      return commit({
        type: "profile",
        agent: n,
        name: d.get("name"),
        role: d.get("role") || role,
        task: d.get("task"),
        source: d.has("source"),
        color: Number(d.get("color")),
      });
    },
  );
}
const modes = {
  collaborative: ["Collaborative", "Everyone contributes as equals."],
  leader: [
    "Team leader",
    "A team member coordinates assignments and progress.",
  ],
  chief: ["Chief", "Your personal assistant coordinates the group."],
};
const coordinationFields = `<label>Team coordination<select name="mode">${Object.entries(
  modes,
)
  .map(([key, [label]]) => `<option value="${key}">${label}</option>`)
  .join("")}</select></label>
<small id="modeHint" aria-live="polite"></small>
<label hidden id="leadField">Choose a leader<select name="lead" required></select></label>`;
function setupModes(group) {
  const form = $("dialog form"),
    { mode, lead } = form.elements;
  mode.value = group?.mode ?? "collaborative";
  function refresh() {
    const ids = group?.ids ?? new FormData(form).getAll("members").map(Number);
    const previous = lead.value;
    lead.disabled = mode.value !== "leader";
    $("#leadField").hidden = lead.disabled;
    $("#modeHint").textContent = modes[mode.value][1];
    lead.replaceChildren(new Option("Select a team member", ""));
    for (const id of ids)
      lead.add(
        new Option(s.agents[id][0] + " · " + s.agents[id][1], String(id)),
      );
    if (previous && ids.includes(Number(previous))) lead.value = previous;
  }
  form.onchange = (e) => {
    if (["mode", "members"].includes(e.target.name)) refresh();
  };
  refresh();
  if (group?.mode === "leader") lead.value = group.lead;
}
function coordination(data) {
  return {
    mode: data.get("mode"),
    lead: data.has("lead") ? Number(data.get("lead")) : null,
  };
}
function coordinator(g) {
  return g.mode === "chief" ? 0 : g.mode === "leader" ? g.lead : null;
}
function editMode(i) {
  const g = s.groups[i];
  modal(
    "Team coordination",
    coordinationFields +
      "<small>Changing leaders keeps the conversation, assignments, progress and decisions together. The outgoing leader stays on the team.</small>",
    "Save changes",
    (data) => commit({ type: "coordinate", group: i, ...coordination(data) }),
  );
  setupModes(g);
}
function modeButton(g, i) {
  const mode = g.mode ?? "collaborative";
  const name =
    mode === "leader"
      ? s.agents[g.lead][0]
      : mode === "chief"
        ? s.agents[0][0]
        : "";
  return btn(
    modes[mode][0] + (name && name !== modes[mode][0] ? " · " + esc(name) : ""),
    `editMode(${i})`,
    "blue tile",
    "Settings",
  );
}
function group(ids = [], project = false) {
  const name = "";
  modal(
    project ? "New project" : "New group chat",
    field(project ? "Project name" : "Group name", "name", name) +
      s.agents
        .map((a, i) => check("members", esc(a[0]), ids.includes(i), i))
        .join("") +
      field("How should they work together?", "job") +
      coordinationFields +
      check("save", "Save team for reuse") +
      '<small role="alert"></small>',
    "Start chat",
    (d) => {
      const members = d.getAll("members").map(Number);
      if (members.length < (project ? 1 : 2)) {
        $("dialog [role=alert]").textContent = project
          ? "Choose at least one agent."
          : "Choose at least two agents.";
        return false;
      }
      const nextRoom = "g" + s.groups.length;
      return commit(
        {
          type: "group",
          project,
          name: d.get("name"),
          ids: members,
          ...coordination(d),
          job: d.get("job"),
          saved: d.has("save"),
        },
        () => chat(nextRoom),
      );
    },
  );
  setupModes();
}
const groupAction = (g, i) =>
  g.saved
    ? btn("Reuse team", `group(s.groups[${i}].ids)`)
    : btn("Save team", `commit({type:'saveTeam',group:${i}})`);
const groupCard = (g, i) =>
  `<article><h3>${esc(g.name)}</h3><p>${esc(g.job)}</p>${btn("Open chat", `chat('g${i}')`, "soft", "MessageCircle")}${groupAction(g, i)}</article>`;
const teams = () =>
  "<h2>Saved teams</h2>" +
  s.groups.map((g, i) => (g.saved ? groupCard(g, i) : "")).join("");
const help = () =>
  `<article><h3>Getting started</h3><p>Choose a job, name your agent and select the sources it can use. Start a group chat to bring agents together.</p>${btn("Ask " + esc(s.agents[0][0]), "chat('a0')", "blue", "CircleHelp")}</article>`;
function directory() {
  return `<article>${btn("New group chat", "group()", "primary", "Plus")}${s.groups.map((g, i) => btn(esc(g.name), `chat('g${i}')`, "tile", "Users")).join("")}${btn("Supplier thread", "chat('t')", "tile", "MessageCircle")}<hr>${s.agents.map((_, i) => person(i)).join("")}</article>`;
}
function chat(r) {
  room = r;
  go("Chats");
}
function rehearse(i) {
  commit({ type: "rehearse", group: i });
}
const decisionStatus = (r) =>
  r.status === "Approved" && r.expiresAt <= Date.now() ? "Expired" : r.status;
async function showAccess(group) {
  modal(
    "Team access",
    '<p>Members can read this group’s job and conversation. Connected apps and external tools are off.</p><div id="access">Checking permissions…</div>',
  );
  const box = $("#access");
  try {
    const members = await request(account.base + "/access?group=" + group);
    box.innerHTML = members
      .map(
        (a) =>
          `<hr><b>${esc(a.name)}</b>${a.coordinates ? " · Coordinator" : ""}<small>${a.quotes ? "Can read Kite quotes" : "No quote access"}${a.preference ? " · Short summaries" : ""}</small>`,
      )
      .join("");
    if (s.groups[group].study)
      box.insertAdjacentHTML("beforeend", drivePanel(group));
  } catch {
    box.textContent = "Couldn’t check access. Reload and try again.";
  }
}
function requestList(g, i) {
  if (!g.requests) return "";
  return `<article><h3>${esc(g.name)} · Sample requests</h3><small>Requested by ${esc(g.requests[0].leader)}. Each decision applies only to that action.</small>${g.requests.map((r, j) => btn(esc(r.title) + " · " + decisionStatus(r), `reviewAction(${i},${j})`, "tile", r.status === "Pending" ? "Clock" : "ChevronRight")).join("")}</article>`;
}
function leaderPanel(g, i) {
  if (g.requests) {
    const lead = coordinator(g),
      task = g.assignment;
    const owner =
      lead === null
        ? "Collaborative"
        : "Coordinated by " + esc(s.agents[lead][0]);
    const pending = g.requests.filter((r) => r.status === "Pending").length;
    return (
      `<article><h3>Work in progress</h3><small>${owner} · ${pending} pending</small>${task ? `<hr><b>${esc(task.task)} · ${esc(s.agents[task.assignee][0])}</b><small>${esc(task.progress)}</small>` : ""}</article>` +
      requestList(g, i) +
      (lead !== null && g.requests.some((r) => r.status === "Stale")
        ? btn("Request fresh decisions", "rehearse(" + i + ")", "blue")
        : "")
    );
  }
  if (g.study && g.study.stage !== "review") return "";
  if (!["leader", "chief"].includes(g.mode)) return "";
  return `<article><h3>Leader permissions</h3><p>Leaders can assign tasks, coordinate teammates and ask for revisions. Spending, publishing and contacting anyone outside the team need your approval.</p><small>Try a fictional Kite launch. No external actions will run.</small>${btn("Simulate leader actions", `rehearse(${i})`, "blue tile", "ArrowRight")}</article>`;
}
function reviewAction(i, j) {
  const g = s.groups[i],
    r = g.requests[j],
    pending = r.status === "Pending",
    approved = decisionStatus(r) === "Approved";
  const details = Object.entries(r.payload)
    .map(
      ([key, value]) =>
        `<p><b>${esc(key === "amountCents" ? "Amount" : key[0].toUpperCase() + key.slice(1))}</b><br>${esc(key === "amountCents" ? money(value / 100) : value)}</p>`,
    )
    .join("");
  const canRun =
    approved && coordinator(g) !== null && Date.now() < r.expiresAt;
  modal(
    esc(r.title),
    `<p>Requested by ${esc(r.leader)} for ${esc(g.name)}</p>${details}<small>${decisionStatus(r)} · Approval lasts one hour and covers one dry run. Nothing is paid, published or sent.</small>` +
      (g.study &&
      r.payload.kind === "contact" &&
      (pending || approved) &&
      coordinator(g) !== null &&
      r.payload.recipient !== "orders@northmill.example"
        ? btn(
            "Change to orders@northmill.example",
            "commit({type:'editRecipient',group:" +
              i +
              ",recipient:'orders@northmill.example'})",
            "soft tile",
          )
        : "") +
      (decisionStatus(r) === "Expired" && coordinator(g) !== null
        ? btn(
            "Request new approval",
            `commit({type:'renew',group:${i},id:'${r.id}'})`,
            "blue",
          )
        : pending
          ? btn("Decline", `decideAction(${i},${j},false)`, "tile")
          : approved
            ? `<p>Valid until ${new Date(r.expiresAt).toLocaleString()}</p>` +
              btn(
                "Revoke approval",
                `commit({type:'revoke',group:${i},id:'${r.id}'})`,
                "soft",
              ) +
              (canRun
                ? btn("Dry run once", `dryRun(${i},${j})`, "primary")
                : "")
            : ""),
    pending ? "Approve this action" : "",
    () => decideAction(i, j, true),
  );
}
function decideAction(i, j, approved) {
  return commit({
    type: "decide",
    group: i,
    id: s.groups[i].requests[j].id,
    decision: approved ? "Approved" : "Declined",
  });
}
function dryRun(i, j) {
  const { id, payload } = s.groups[i].requests[j];
  return commit({ type: "dryRun", group: i, id, payload, delegated: false });
}
function chats() {
  const index = Number(room.slice(1)),
    agent = room.startsWith("a") ? s.agents[index] : null,
    g = room.startsWith("g") ? s.groups[index] : null;
  return `<article><div class="row">${agent ? idline(index) : `<div class="grow"><h2>${g ? esc(g.name) : "Supplier thread"}</h2><small>${(g ? [...new Set(g.mode === "chief" ? [...g.ids, 0] : g.ids)] : [1]).map((i) => esc(s.agents[i][0])).join(", ")}</small></div>`}</div><hr>
 ${g ? modeButton(g, index) + btn("Team access", `showAccess(${index})`, "soft tile") : ""}
 ${g ? esc(g.job) : agent ? esc(agent[2]) : "1. Collected three quotes.<br>2. Compared quantities and shipping.<br>3. " + status()}
 ${room === "t" || room === "g0" ? btn("Supplier quotes", "review()", "tile", "FolderOpen") : ""}
 <div class="messages">${(s.messages[room] || []).map((m) => `<div class="${m.reply ? "soft" : "bubble"}">${esc(m.text)}</div>`).join("")}</div>
 <form class="row" onsubmit="send(event)"><input required pattern=".*\\S.*" aria-label="Message" placeholder="Write a message" maxlength="500"><button class="primary" aria-label="Send message">${icons.ArrowUp}</button></form><small style="margin-top:12px">Local rehearsal · ${room === "a0" ? "Scripted guidance" : "Messages stay on this device"}</small></article>${g?.study ? drivePanel(index) : ""}${g ? groupAction(g, index) + leaderPanel(g, index) : ""}`;
}
function send(e) {
  e.preventDefault();
  const text = e.target.querySelector("input").value;
  commit({ type: "message", room, text }, () =>
    $("input[aria-label=Message]").focus(),
  );
}
const money = (v) => "$" + v.toFixed(2);
const quotes = () => [
  ["North Mill", 8, s.price],
  ["Ridge", 8.5, 12],
  ["Field", 9, 0],
];
function recommend() {
  const ranked = quotes()
    .map(([name, p, f]) => [name, Math.round((50 * p + f) * 100) / 100])
    .sort((a, b) => a[1] - b[1]);
  return ranked[0][1] === ranked[1][1]
    ? "North Mill and Ridge tie at $437.00."
    : ranked[0][0] +
        " has the lowest delivered cost at " +
        money(ranked[0][1]) +
        " for 50 shirts.";
}
function review() {
  const missing = s.price === null;
  modal(
    "Supplier comparison",
    `<p class="muted">Kite launch · Sample quotes · Version ${s.revision}</p>${quotes()
      .map(
        ([name, p, f]) =>
          `<div class="row spread line"><span>${name}<small>50 × ${money(p)} + ${f === null ? "shipping" : money(f)}</small></span><b>${f === null ? "Pending" : money(50 * p + f)}</b></div>`,
      )
      .join("")}<br>` +
      (missing
        ? '<label>North Mill shipping ($)<input required type="number" step=".01" min="0" max="9999" name="price" placeholder="Try 25"></label>'
        : `<p>${recommend()}</p>${s.notes.map(esc).join("<br>")}<hr>${s.approved ? "<p>Approved for this draft only.</p>" : ""}${btn("Revise draft", "revise()", "soft", "PenLine")}<small style="margin-top:12px">Approval records a local decision. No order is placed.</small>`),
    missing
      ? "Calculate totals"
      : s.approved
        ? ""
        : "Approve version " + s.revision,
    (d) => {
      return missing
        ? commit(
            {
              type: "quote",
              price: Number(d.get("price")),
              note: null,
              revision: s.revision,
            },
            review,
          )
        : commit({ type: "approveDraft", revision: s.revision });
    },
  );
}
function revise() {
  modal(
    "Revise draft",
    `<label>Shipping ($)<input required name="price" type="number" step=".01" min="0" max="9999" value="${s.price}"></label>` +
      field("Revision note", "note") +
      "<small>A new version requires fresh approval.</small>",
    "Save revision",
    (d) => {
      return commit({
        type: "quote",
        price: Number(d.get("price")),
        note: d.get("note"),
        revision: s.revision,
      });
    },
  );
}
function settings() {
  modal(
    account.name + " · Local sample",
    btn("Set up your workspace", "welcome()", "tile", "CircleHelp") +
      "<p>Use fictional details only. Changes are saved to your private workspace on this Mac.</p>" +
      check("reminder", "Show Friday reminder", s.reminder) +
      check("memory", "Remember a preference for short summaries", s.memory) +
      "<small>Sample preference only. No model, device alerts or connected apps.</small><hr>" +
      btn("Sign out", "signOut()", "blue") +
      btn("Reset sample data", "resetSample()", "soft", "RotateCcw"),
    "Save settings",
    (d) => {
      return commit({
        type: "settings",
        memory: d.has("memory"),
        reminder: d.has("reminder"),
      });
    },
  );
}
function welcome() {
  modal(
    "Get started",
    "<p>Try a fictional clothing launch or create your own sample project. Your assistant can offer scripted guidance when you ask.</p>" +
      field("Your assistant’s name", "chief", s.agents[0][0]) +
      '<label>Start with<select name="start"><option>Kite launch</option><option>New project</option><option>New agent</option></select></label>',
    "Continue",
    (d) => {
      return commit({ type: "rename", name: d.get("chief") }, () => {
        if (d.get("start") === "New project") group([], true);
        else if (d.get("start") === "New agent") add();
        else go("Home");
      });
    },
  );
}
function resetSample() {
  modal(
    "Clear sample changes?",
    "<p>This removes your local edits, agents and conversations.</p>",
    "Restore original sample",
    () => {
      page = "Home";
      room = "g0";
      return commit({ type: "reset" });
    },
  );
}
