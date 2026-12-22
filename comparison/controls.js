// Loaded only in the disposable comparison workspace.
function driveUpdates(inbox = false) {
  return s.groups
    .map((g, i) => {
      const job = g.study;
      if (!job?.milestone || (inbox && job.stage !== "paused")) return "";
      return `<article><small>${esc(g.name)} · ${esc(s.agents[job.agent][0])}</small><h3>${esc(job.milestone)}</h3>${btn("Open research", `chat('g${i}')`, "blue")}</article>`;
    })
    .join("");
}

function drivePanel(i) {
  const j = s.groups[i].study;
  const name = esc(s.agents[j.agent][0]);
  const grant = s.drive.grants.find(
    (a) =>
      a.actor === j.agent &&
      (a.duration === "remember" ||
        (a.group === i && (a.duration === "project" || a.task === j.task))),
  );
  const scope = {
    task: "This task only",
    project: "This project",
    remember: "Remember for this agent",
  };
  const action = (text, type, cls = "primary") =>
    btn(text, `commit({type:'${type}',group:${i}})`, cls);
  const run =
    j.stage === "ready"
      ? action("Compare suppliers", "research")
      : j.stage === "paused"
        ? j.revised
          ? action("Resume research", "research")
          : action("Use revised sheet", "reviseSheet")
        : "<small>Research complete</small>";
  return `<article><small>Simulated Google Drive · ${name}</small><h3>Supplier sheet</h3>${
    grant
      ? `<p>${scope[grant.duration]}</p><div class="row wrap">${run}${action("Revoke file access", "withdraw", "soft")}</div>`
      : btn("Choose file", `chooseSource(${i})`, "blue")
  }</article>`;
}

function chooseSource(group) {
  const agent = esc(s.agents[s.groups[group].study.agent][0]);
  modal(
    "File access",
    `<label>Simulated Google Drive<select name="file"><option value="${esc(s.drive.file)}">Supplier sheet</option></select></label>
    <label>Access for ${agent}<select name="duration"><option value="task">This task only</option><option value="project">This project</option><option value="remember">Remember for this agent</option></select></label>
    <p id="scope-note" aria-live="polite"></p><small>Lasting memory requires separate permission.</small>`,
    "Allow access",
    (data) =>
      commit({
        type: "grant",
        group,
        file: data.get("file"),
        duration: data.get("duration"),
      }),
  );
  const select = $("dialog select[name=duration]");
  select.onchange = () =>
    ($("#scope-note").textContent = {
      task: "Access ends when the task finishes or is cancelled.",
      project: "Access continues for other tasks in this project.",
      remember:
        "This agent can reuse the file in your other projects automatically until you revoke access.",
    }[select.value]);
  select.onchange();
}
