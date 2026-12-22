const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  main = $("main");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const initial = () => ({
  agents: [
    ["Chief", "Personal assistant", "Help me decide what to do next"],
    ["Mira", "Researcher", "Compare three suppliers"],
    ["Otis", "Launch planner", "Plan the first drop"],
    ["Lumi", "Designer", "Prepare three shirt colors"],
  ],
  groups: [
    {
      name: "Kite launch",
      ids: [1, 2, 3],
      job: "Plan our first run of 50 shirts.",
      saved: true,
    },
  ],
  messages: {},
  price: null,
  approved: false,
  revision: 1,
  notes: [],
  reminder: true,
  memory: false,
  colors: [0, 1, 2, 3],
});
const key = "zoke.sample.v1";
let s = JSON.parse(localStorage.getItem(key) || "null") || initial(),
  page = "Home",
  room = "g0";
const save = () => localStorage.setItem(key, JSON.stringify(s));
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
  `<article><div class="row spread"><h3 style="margin:0">My agents</h3>${round("Plus", "Add agent", "add()")}</div>${s.agents.map((_, i) => person(i)).join("")}<hr>${btn("New group chat", "group()", "blue tile", "Users")}</article>`;
const meeting = () =>
  s.reminder
    ? `<article><small>Reminder</small><h3>Launch check-in</h3><div class="row line">${icons.CalendarDays} Friday at 10 AM</div>${btn("Open project", "chat('g0')", "", "MessageCircle")}${btn("Dismiss", "dismiss()", "muted")}</article>`
    : "";
function dismiss() {
  s.reminder = false;
  render();
}
const status = () =>
  s.approved ? "Approved" : s.price === null ? "Needs input" : "Review draft";
function feed() {
  return `<article><div class="row">${idline(1)}<b class="tag">${status()}</b></div>
<div class="post"><small>Kite launch</small><h2>Three suppliers for the first drop</h2><p>${s.price === null ? "I compared quotes for 50 shirts. North Mill has the lowest base price, but I still need its shipping cost." : recommend()}</p></div>
<img class="banner" src="shirts.svg" alt="Kite shirt samples in ivory, blue and navy">
<div class="row spread wrap" style="margin-top:18px">${btn("Thread · " + (s.messages.t || []).length, "chat('t')", "", "MessageCircle")}${btn(s.approved ? "View decision" : "Compare quotes", "review()", "primary", "ArrowRight")}</div></article>
<article><div class="row">${idline(2)}<small>Kite launch</small></div><h2 class="post">First drop schedule</h2><p>Allow two weeks for production and three days to check the fit and photograph each color.</p>${btn("Discuss the plan", "chat('g0')", "soft", "MessageCircle")}</article>`;
}
function go(p) {
  page = p;
  render();
  window.scrollTo(0, 0);
}
function render() {
  save();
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
      )}</nav><div class="row"><small>Local sample</small>${round("Settings", "Settings", "settings()")}</div>`;
  const body = {
    Home: () =>
      s.groups
        .map((g, i) =>
          g.requests?.some((r) => r.status === "Pending")
            ? requestList(g, i)
            : "",
        )
        .join("") + feed(),
    Projects: () =>
      `<article>${btn("New project", "group([],true)", "blue", "Plus")}<hr><h2>Kite launch</h2><p>50 shirts · 3 colors</p><div class="row wrap">${[1, 2, 3].map(avatar).join("")}${btn("Project chat", "chat('g0')", "blue", "MessageCircle")}</div></article>` +
      feed() +
      s.groups
        .slice(1)
        .map((g, i) => (g.project ? groupCard(g, i + 1) : ""))
        .join(""),
    Chats: chats,
    Agents: () => roster() + teams(),
    Inbox: () =>
      s.groups.map(requestList).join("") +
      `<article><h2>${status()}</h2>${btn("Kite supplier comparison", "review()", "tile", "ChevronRight")}</article>` +
      meeting(),
  }[page]();
  main.innerHTML = `<div class="row spread" style="margin-bottom:22px"><h1 style="margin:0">${page}</h1>${btn("Add agent", "add()", "dark", "Plus")}</div><div class="grid"><section>${body}</section><aside>${page === "Agents" ? help() : page === "Chats" ? directory() : roster()}${page === "Home" ? meeting() : ""}</aside></div>`;
  const box = $(".messages");
  if (box) box.scrollTop = box.scrollHeight;
}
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
      check(
        "source",
        "Include Kite supplier quotes",
        source || (i === 1 && source === undefined),
      ) +
      "<small>Job only unless selected. No connected apps or external actions.</small>",
    fresh ? "Create agent" : "Save profile",
    (d) => {
      s.agents[n] = [
        d.get("name"),
        d.get("role") || role,
        d.get("task"),
        d.has("source"),
      ];
      s.colors[n] = Number(d.get("color"));
      if (fresh) page = "Agents";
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
function changeCoordinator(i, next) {
  const g = s.groups[i];
  const before = coordinator(g);
  const after = coordinator(next);
  // Work, decisions and the conversation belong to the group, never to a leader.
  Object.assign(g, next);
  if (before === after) return;
  if (before !== null && !g.ids.includes(before)) g.ids.push(before);
  const update =
    after === null
      ? "The team now works collaboratively."
      : s.agents[after][0] + " now coordinates this team.";
  const previous =
    before === null
      ? ""
      : " " + s.agents[before][0] + " remains a team member.";
  (s.messages["g" + i] ??= []).push({ reply: true, text: update + previous });
}
function editMode(i) {
  const g = s.groups[i];
  modal(
    "Team coordination",
    coordinationFields +
      "<small>Changing leaders keeps the conversation, assignments, progress and decisions together. The outgoing leader stays on the team.</small>",
    "Save changes",
    (data) => changeCoordinator(i, coordination(data)),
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
      s.groups.push({
        project,
        name: d.get("name"),
        ids: members,
        ...coordination(d),
        job: d.get("job"),
        saved: d.has("save"),
      });
      chat("g" + (s.groups.length - 1));
    },
  );
  setupModes();
}
const groupAction = (g, i) =>
  g.saved
    ? btn("Reuse team", `group(s.groups[${i}].ids)`)
    : btn("Save team", `s.groups[${i}].saved=true;render()`);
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
const sampleRequests = [
  ["Spend $20", "Pay North Mill $20 USD for one sample shirt."],
  [
    "Publish a post",
    "Publish on the public Kite page",
    "Our first collection comes in ivory, blue and navy.",
  ],
  [
    "Contact a supplier",
    "Email samples@northmill.example",
    "Can you confirm shipping for 50 shirts?",
  ],
];
function rehearse(i) {
  const g = s.groups[i];
  const id = coordinator(g);
  if (id === null || g.requests) return;
  const member = g.ids.find((n) => n !== id);
  const leader = s.agents[id][0];
  const log = (s.messages["g" + i] ??= []);
  if (member !== undefined) {
    const name = s.agents[member][0];
    g.assignment = {
      assignee: member,
      task: "First draft",
      progress: "Revision requested",
    };
    for (const text of [
      `Assigned the first draft to ${name}.`,
      `Scheduled a team review after ${name} finishes.`,
      `Asked ${name} to revise the draft before review.`,
    ])
      log.push({ reply: true, text: leader + " · Sample work — " + text });
  }
  g.requests = sampleRequests.map(([title, detail, copy]) => ({
    leader,
    title,
    detail,
    copy,
    status: "Pending",
  }));
  render();
}
function requestList(g, i) {
  if (!g.requests) return "";
  return `<article><h3>${esc(g.name)} · Sample requests</h3><small>Requested by ${esc(g.requests[0].leader)}. Each decision applies only to that action.</small>${g.requests.map((r, j) => btn(esc(r.title) + " · " + r.status, `reviewAction(${i},${j})`, "tile", r.status === "Pending" ? "Clock" : "ChevronRight")).join("")}</article>`;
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
      requestList(g, i)
    );
  }
  if (!["leader", "chief"].includes(g.mode)) return "";
  return `<article><h3>Leader permissions</h3><p>Leaders can assign tasks, coordinate teammates and ask for revisions. Spending, publishing and contacting anyone outside the team need your approval.</p><small>Try a fictional Kite launch. No external actions will run.</small>${btn("Simulate leader actions", `rehearse(${i})`, "blue tile", "ArrowRight")}</article>`;
}
function reviewAction(i, j) {
  const r = s.groups[i].requests[j],
    pending = r.status === "Pending";
  modal(
    esc(r.title),
    `<p>Requested by ${esc(r.leader)} for ${esc(s.groups[i].name)}</p><p>${esc(r.detail)}</p>${r.copy ? `<blockquote>${esc(r.copy)}</blockquote>` : ""}<small>Local sample · ${r.status}. Nothing will be paid, published or sent.</small>${pending ? btn("Decline", `decideAction(${i},${j},false)`, "tile") : ""}`,
    pending ? "Approve this action" : "",
    () => {
      decideAction(i, j, true);
      return false;
    },
  );
}
function decideAction(i, j, approved) {
  const r = s.groups[i].requests[j];
  if (r.status !== "Pending") return;
  r.status = approved ? "Approved" : "Declined";
  dialog.close();
  render();
}
function chats() {
  const index = Number(room.slice(1)),
    agent = room.startsWith("a") ? s.agents[index] : null,
    g = room.startsWith("g") ? s.groups[index] : null;
  return `<article><div class="row">${agent ? idline(index) : `<div class="grow"><h2>${g ? esc(g.name) : "Supplier thread"}</h2><small>${(g ? [...new Set(g.mode === "chief" ? [...g.ids, 0] : g.ids)] : [1]).map((i) => esc(s.agents[i][0])).join(", ")}</small></div>`}</div><hr>
 ${g ? modeButton(g, index) : ""}
 ${g ? esc(g.job) : agent ? esc(agent[2]) : "1. Collected three quotes.<br>2. Compared quantities and shipping.<br>3. " + status()}
 ${room === "t" || room === "g0" ? btn("Supplier quotes", "review()", "tile", "FolderOpen") : ""}
 <div class="messages">${(s.messages[room] || []).map((m) => `<div class="${m.reply ? "soft" : "bubble"}">${esc(m.text)}</div>`).join("")}</div>
 <form class="row" onsubmit="send(event)"><input required pattern=".*\\S.*" aria-label="Message" placeholder="Write a message" maxlength="500"><button class="primary" aria-label="Send message">${icons.ArrowUp}</button></form><small style="margin-top:12px">Local rehearsal · ${room === "a0" ? "Scripted guidance" : "Messages stay on this device"}</small></article>${g ? groupAction(g, index) + leaderPanel(g, index) : ""}`;
}
function send(e) {
  e.preventDefault();
  const text = e.target.querySelector("input").value;
  const log = (s.messages[room] ??= []);
  log.push({ text });
  if (room === "a0")
    log.push({
      reply: true,
      text: /group|team/i.test(text)
        ? "Choose New group chat, pick two agents and tell them how to split the work. Save the team to use it again."
        : s.price === null
          ? "Start with the missing shipping cost in Inbox. Open the comparison and enter a sample amount to see the total."
          : "Open the supplier comparison in Inbox. Check the totals and decide whether to revise or approve the draft.",
    });
  if (room === "a0" && s.memory)
    log.at(-1).text = log.at(-1).text.split(". ")[0] + ".";
  render();
  $(" .row input[aria-label=Message]").focus();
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
      if (missing) {
        s.price = Number(d.get("price"));
        save();
        render();
        review();
        return false;
      }
      s.approved = true;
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
      s.price = Number(d.get("price"));
      s.notes.push("v" + ++s.revision + " · " + d.get("note"));
      s.approved = false;
    },
  );
}
function settings() {
  modal(
    "Sample settings",
    btn("Set up your workspace", "welcome()", "tile", "CircleHelp") +
      "<p>Use fictional details only. This browser stores your changes locally.</p>" +
      check("reminder", "Show Friday reminder", s.reminder) +
      check("memory", "Remember a preference for short summaries", s.memory) +
      "<small>Sample preference only. No model, device alerts or connected apps.</small><hr>" +
      btn("Reset sample data", "resetSample()", "soft", "RotateCcw"),
    "Save settings",
    (d) => {
      s.memory = d.has("memory");
      s.reminder = d.has("reminder");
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
      s.agents[0][0] = d.get("chief");
      render();
      if (d.get("start") === "New project") {
        group([], true);
        return false;
      }
      if (d.get("start") === "New agent") {
        add();
        return false;
      }
      page = "Home";
    },
  );
}
function resetSample() {
  modal(
    "Clear sample changes?",
    "<p>This removes your local edits, agents and conversations.</p>",
    "Restore original sample",
    () => {
      s = initial();
      page = "Home";
      room = "g0";
    },
  );
}
render();

if (location.hash === "#start") {
  welcome();
  history.replaceState(null, "", location.href.split("#")[0]);
}
