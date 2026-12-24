// The frame keeps Timeline, Proof, Duet and the selected calendar in one session.
window.addEventListener("message", (event) => {
  if (event.source !== parent) return;
  const request = event.data;
  if (request.kind === "quickTasks") {
    quickTasks = request.tasks;
    if (page === 1) render();
  }
  if (request.kind === "pauseAll") {
    for (const job of Object.values(s.jobs)) job.status = 1;
    render();
  }
  if (request.kind === "pausePlan" && s.jobs[request.j]) {
    const job = s.jobs[request.j];
    job.status = job.status ? 0 : 1;
    render();
  }
  if (request.kind === "resumePlan" && s.jobs[request.j]) resumeP(request.j);
  if (request.kind === "visit" && pages.includes(request.name)) {
    routeHash = url(0, pages.indexOf(request.name));
    route();
  }
  if (request.kind === "roster") {
    for (const [index, person] of request.members.slice(0, 8).entries()) {
      names[index] = esc(person.name);
      roles[index] = esc(person.detail);
      s.lookT[index] = person.portrait;
    }
    render();
  }
  if (request.kind === "approval" && s.accepted[0] !== request.approved) {
    s.accepted[0] = request.approved;
    render();
  }
});

let quickTasks = [];
function quickWork(j) {
  const matches = quickTasks.filter(
    (x) => x.project === ["wild", "season", "night"][j],
  );
  return matches
    .map((x) =>
      B(
        I("message-square") +
          info(esc(x.title), "Home · " + x.status) +
          I("arrow-right"),
        "openQuickRun(" + quickTasks.indexOf(x) + ")",
        "line",
      ),
    )
    .join("");
}
function openQuickRun(index) {
  parent.postMessage({ kind: "openRun", id: quickTasks[index].id }, "*");
}
