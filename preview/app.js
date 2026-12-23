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
  `<article><div class="row spread"><h3 style="margin:0">My agents</h3>${round("Plus", "Add agent", "add()")}</div>${s.agents.map((_, i) => person(i)).join("")}<hr>${btn("New group chat", "group()", "blue tile", "Users")}</article>`;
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
  page = p;
  render();
  if (decisionPage()) refreshDecisions();
  window.scrollTo(0, 0);
}
let expiryTimer;
function trackDecisionExpiry() {
  clearTimeout(expiryTimer);
  if (!decisionPage()) return;
  const now = Date.now();
  const expiry = Math.min(...s.groups.flatMap(g =>
    (g.requests || []).filter(r => r.status === "Approved" && r.expiresAt > now)
      .map(r => r.expiresAt),
  ));
  if (!Number.isFinite(expiry)) return;
  expiryTimer = setTimeout(() => {
    if (failed || !decisionPage()) return;
    if (dialog.dataset.decision) dialog.close();
    render();
  }, expiry - now);
}
function render() {
  trackDecisionExpiry();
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
    Home: () =>
      (s.drive ? driveUpdates() : "") +
      s.groups
        .map((g, i) =>
          g.requests?.some((r) => r.status === "Pending")
            ? requestList(g, i)
            : "",
        )
        .join("") +
      feed(),
    Projects: () =>
      boardLink() +
      `<article>${btn("Search workspace", "searchWorkspace()", "soft") + btn("New project", "group([],true)", "blue", "Plus")}<hr><h2>Kite launch</h2><p>50 shirts · 3 colors</p><div class="row wrap">${[1, 2, 3].map(avatar).join("")}${btn("Project chat", "chat('g0')", "blue", "MessageCircle")}</div></article>` +
      feed() +
      s.groups
        .slice(1)
        .map((g, i) => (g.project ? groupCard(g, i + 1) : ""))
        .join(""),
    Chats: chats,
    Agents: () => roster() + teams(),
    Board: () =>
      btn("Back to Inbox", "go('Inbox')", "soft") +
      (decisions() || "<article>No team requests yet.</article>"),
    Inbox: () =>
      boardLink() +
      (s.drive ? driveUpdates(true) : "") +
      decisions() +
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
      (i === 0 || i === 1 ? check("source", "Include Kite supplier quotes", source) : "") +
      "<small>Set project instructions and access in each project.</small>",
    fresh ? "Create agent" : "Save profile",
    (d) => {
      if (fresh) page = "Agents";
      return commit({
        type: "profile",
        agent: n,
        name: d.get("name"),
        role: d.get("role") || role,
        task: d.get("task"),
        source: i === 0 || i === 1 ? d.has("source") : source,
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
    (data) => {
      const choice = { group: i, ...coordination(data) };
      return commit({ type: "reviewLeadership", ...choice }, (review) =>
        showLeadershipChange(choice, review),
      );
    },
  );
  setupModes(g);
}
function showLeadershipChange(choice, { version, confirmation, from, to }) {
  const cancel = () => commit({ type: "cancelLeadership", confirmation }, null, version);
  if (!dialog.open) {
    // Escape may have closed the form while the review was loading.
    pending.then(cancel);
    return;
  }
  const label = (person) => person ? esc(person.name) : "No leader (collaborative)";
  const changing = from?.id !== to?.id;
  modal(
    changing ? "Change team leader?" : "Save team settings?",
    "<p>Current leader<br><b>" + label(from) + "</b></p>" +
      "<p>New leader<br><b>" + label(to) + "</b></p>" +
      "<p>Your conversations, tasks and progress will stay in place.</p>" +
      (changing ? "<p>Delegated permissions will end. Actions approved under the previous leader will need fresh approval.</p>" : "") +
      btn("Cancel", "dialog.close()", "tile"),
    "Confirm change",
    () => {
      dialog.removeEventListener("close", cancel);
      return commit({ type: "coordinate", ...choice, confirmation }, null, version);
    },
  );
  dialog.addEventListener("close", cancel, { once: true });
  $("dialog form button").focus();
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
function boardLink() {
  return btn("Board", "go('Board')", "soft", "Folder");
}
function decisions() {
  return s.groups.map(requestList).join("");
}
function requestList(g, i) {
  if (!g.requests?.length) return "";
  return `<article><h3>${esc(g.name)} · Sample requests</h3><small>Each decision applies only to the action shown.</small>${g.requests.map((r, j) => btn(esc(r.title) + " · " + decisionStatus(r), `reviewAction(${i},${j})`, "tile", r.status === "Pending" ? "Clock" : "ChevronRight")).join("")}</article>`;
}
function leaderPanel(g, i) {
  if (g.projectKind) return requestList(g, i);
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
    lead = g.projectKind === "supplier" ? s.agentIds.indexOf(g.projectActorId) : coordinator(g),
    actorId = lead === null ? null : s.agentIds?.[lead],
    inherited = actorId && actorId !== r.leaderId,
    version = account.version,
    approved = decisionStatus(r) === "Approved";
  const details = Object.entries(r.payload)
    .map(
      ([key, value]) =>
        `<p><b>${esc(key === "amountCents" ? "Amount" : key[0].toUpperCase() + key.slice(1))}</b><br>${esc(key === "amountCents" ? money(value / 100) : value)}</p>`,
    )
    .join("");
  const approval = !pending || !actorId ? "" : inherited
    ? "Approve for " + esc(s.agents[lead][0])
    : "Approve this action";
  const explanation = pending && !actorId
    ? "<p>Choose a team leader before approving this request.</p>"
    : inherited && pending
      ? "<p>The leader changed. Only " + esc(s.agents[lead][0]) + " will get permission for this action.</p>"
      : "";
  const canRun =
    approved && !!actorId && Date.now() < r.expiresAt;
  modal(
    esc(r.title),
    `<p>Requested by ${esc(r.leader)} for ${esc(g.name)}</p>${explanation}${details}<small>${decisionStatus(r)} · Approval lasts one hour and covers one dry run. Nothing is paid, published or sent.</small>` +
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
      (decisionStatus(r) === "Expired" && actorId
        ? btn(
            "Request new approval",
            `commit({type:'renew',group:${i},id:'${r.id}'})`,
            "blue",
          )
        : pending
          ? '<button type="button" class="tile" data-review-decline>Decline</button>'
          : approved
            ? `<p>Valid until ${new Date(r.expiresAt).toLocaleString()}</p>` +
              btn(
                "Revoke approval",
                `commit({type:'revoke',group:${i},id:'${r.id}'})`,
                "soft",
              ) +
              (canRun
                ? '<button type="button" class="primary" data-review-run>Dry run once</button>'
                : "")
            : ""),
    approval,
    approval ? () => decideAction(g.id, r.id, true, actorId, version) : null,
  );
  dialog.querySelector("[data-review-decline]")?.addEventListener("click",
    () => decideAction(g.id, r.id, false, undefined, version));
  dialog.querySelector("[data-review-run]")?.addEventListener("click",
    () => commit({ type: "dryRun", group: g.id, id: r.id, payload: r.payload, delegated: false }, undefined, version));
  dialog.dataset.decision = r.id;
  dialog.addEventListener("close", () => {
    delete dialog.dataset.decision;
  }, { once: true });
}
function decideAction(group, id, approved, actorId, version) {
  return commit({
    type: "decide",
    ...(approved ? { actorId } : {}),
    group, id,
    decision: approved ? "Approved" : "Declined",
  }, undefined, version);
}
function projectWork(g, i) {
  if (!g.project || (!g.projectKind && (g.requests || g.supplierTask || g.supplierGrant))) return "";
  if (!g.projectKind) return `<article><h3>Project assignment</h3>${btn("Assign project work", `projectAssignment(${i})`, "blue")}</article>`;
  const actor = s.agentIds.indexOf(g.projectActorId);
  const summary = `<h3>Project assignment</h3><p><b>${esc(s.agents[actor][0])}</b> · ${esc(g.projectInstruction)}</p>`;
  const actions = btn("Edit instructions", `projectAssignment(${i})`, "soft") +
    btn("Check project access", `showAccess(${i})`, "soft");
  return `<article>${summary}${actions}${g.projectKind === "supplier" ? projectSuppliers(g, i) : projectPractice(g, i)}</article>`;
}
function projectAssignment(i) {
  const g = s.groups[i];
  const selected = g.projectActorId ?? s.agentIds[g.ids[0]];
  const actors = `<label>Assigned agent<select name="actorId" ${g.projectKind ? "disabled" : ""}>${g.ids.map(a =>
    `<option value="${s.agentIds[a]}" ${selected === s.agentIds[a] ? "selected" : ""}>${esc(s.agents[a][0])}</option>`).join("")}</select></label>`;
  const tasks = `<label>Supported task<select name="kind" ${g.projectKind ? "disabled" : ""}>
    <option value="supplier">Supplier comparison</option>
    <option value="photography" ${g.projectKind === "photography" ? "selected" : ""}>Photography practice</option>
    </select></label>`;
  modal("Project assignment", actors + tasks + field("Instructions", "task", g.projectInstruction ?? g.job),
    "Save assignment", d => commit({
      type: "projectAssignment", group: g.id, actorId: g.projectActorId ?? d.get("actorId"),
      kind: g.projectKind ?? d.get("kind"), task: d.get("task"),
    }));
}
function projectCommand(i, type, fields = {}) {
  const { id, projectActorId } = s.groups[i];
  return commit({ type, group: id, actorId: projectActorId, ...fields });
}
function projectSuppliers(g, i) {
  const task = g.supplierTask;
  if (!task?.active) return `<hr><h3>Supplier comparison</h3><p>Quote access is off for this task.</p>${
    btn("Grant quote access for this task", `projectCommand(${i},'projectQuoteAccess',{allow:true})`, "blue") }`;
  const result = task.result, request = g.requests?.[0];
  const canCompare = g.projectQuote && !["Pending", "Approved", "Verify"].includes(request?.status);
  const summary = result ? `<p>${esc(result.supplier)} has the lowest delivered cost at <b>${money(result.totalCents / 100)}</b> for ${result.quantity} shirts.</p>` :
    "<p>Enter North Mill shipping to compare three fictional quotes for 50 shirts.</p>";
  const totals = result?.totals ? `<ul>${Object.entries(result.totals).map(([supplier, cents]) =>
    `<li>${esc(supplier)} · ${money(cents / 100)}</li>`).join("")}</ul>` : "";
  return `<hr><h3>Supplier comparison</h3>${summary}${totals}${
    g.projectQuote ? `<p>North Mill shipping · ${money(g.projectQuote.price)}</p>` : ""}${
    btn(g.projectQuote ? "Edit shipping" : "Enter shipping", `projectShipping(${i})`, "blue")}${
    canCompare ? btn("Prepare another draft", `projectCommand(${i},'projectCompare')`, "soft") : ""}${
    btn("Withdraw quote access", `projectCommand(${i},'projectQuoteAccess',{allow:false})`, "soft")}`;
}
function projectShipping(i) {
  const price = s.groups[i].projectQuote?.price;
  modal("North Mill shipping", `<label>Shipping (USD)<input name="price" type="number" min="0" max="9999" step="0.01" required value="${price ?? ""}"></label>`,
    "Save shipping", d => {
      const next = Number(d.get("price"));
      if (next === price) return;
      return projectCommand(i, "projectShipping", { price: next });
    });
}
function projectPractice(g, i) {
  if (!g.practice) return `<hr><h3>Photography practice</h3>${btn("Schedule three sessions", `schedulePractice(${i})`, "blue")}`;
  return `<hr><h3>Photography practice</h3><p>${g.practice.filter(item => item.complete).length} of 3 completed</p><ol>${g.practice.map((item, j) =>
    `<li><b>${esc(item.exercise)}</b><p>${esc(item.date)} · ${item.complete ? "Complete" : "Scheduled"}</p>${item.complete ? "" :
      btn("Reschedule", `schedulePractice(${i},${j})`, "soft") +
      btn("Mark complete", `completePractice(${i},${j})`, "soft")}</li>`).join("")}</ol>`;
}
function schedulePractice(i, j) {
  const g = s.groups[i];
  const item = g.practice?.[j];
  const dateInput = (label, name, value = "") => `<label>${label}<input type="date" name="${name}" required value="${value}"></label>`;
  const alert = '<small role="alert"></small>';
  if (item) {
    modal("Reschedule practice", dateInput("New date", "date", item.date) + alert, "Save date", d => {
      const date = d.get("date");
      if (date === item.date) return;
      if (g.practice.some(other => other.date === date)) {
        $("dialog [role=alert]").textContent = "Choose a date without another practice session.";
        return false;
      }
      return projectCommand(i, "photographySession", { id: item.id, date });
    });
    return;
  }
  modal("Schedule three sessions", ["Framing", "Light", "Motion"].map((name, n) => dateInput(name, "date" + n)).join("") + alert,
    "Save practice plan", d => {
      const dates = [d.get("date0"), d.get("date1"), d.get("date2")];
      if (!(dates[0] < dates[1] && dates[1] < dates[2])) {
        $("dialog [role=alert]").textContent = "Choose three different dates in order.";
        return false;
      }
      return projectCommand(i, "photographyPlan", { dates });
    });
}
function completePractice(i, j) {
  projectCommand(i, "photographySession", { id: s.groups[i].practice[j].id });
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
 <form class="row" onsubmit="send(event)"><input required pattern=".*\\S.*" aria-label="Message" placeholder="Write a message" maxlength="500"><button class="primary" aria-label="Send message">${icons.ArrowUp}</button></form><small style="margin-top:12px">Local rehearsal · ${room === "a0" ? "Scripted guidance" : "Messages stay on this device"}</small></article>${g?.study ? drivePanel(index) : ""}${g ? groupAction(g, index) + projectWork(g, index) + leaderPanel(g, index) : ""}`;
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
