const channel = new BroadcastChannel("zoke");
channel.onmessage = ({ data }) => {
  if (data === "workspace-update") {
    if (decisionPage()) refreshDecisions();
  } else lock();
};
function decisionPage() {
  return page === "Inbox" || page === "Board" ||
    (page === "Chats" && room.startsWith("g") &&
      s?.groups[Number(room.slice(1))]?.projectKind === "supplier");
}
async function refreshDecisions() {
  if (!account || failed || outstanding || !decisionPage()) return;
  try {
    const latest = await request(account.base + "/state");
    if (latest.base !== account.base || latest.expires !== account.expires) return lock();
    if (latest.version <= account.version || !decisionPage() || failed || outstanding) return;
    if (dialog.open) {
      if (!dialog.dataset.decision) {
        dialog.addEventListener("close", refreshDecisions, { once: true });
        return;
      }
      dialog.close();
    }
    account.version = latest.version;
    s = latest.state;
    render();
  } catch {
    lock();
  }
}
let pending = Promise.resolve(),
  outstanding = 0,
  failed = false;
async function request(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    keepalive: method === "PUT" && JSON.stringify(data).length < 15000,
  });
  if (!response.ok) {
    await response.text();
    throw new Error(String(response.status));
  }
  return response.json();
}
function lock() {
  document.body.replaceChildren();
  location.replace("app.html");
}
addEventListener("pagehide", () => (document.body.style.visibility = "hidden"));
addEventListener("pageshow", (event) => {
  if (event.persisted) lock();
});
async function checkSession() {
  if (!account) return;
  try {
    const session = await request("/api/session");
    if (session.base !== account.base || session.expires !== account.expires)
      lock();
    else if (session.version > account.version && decisionPage()) await refreshDecisions();
  } catch {
    lock();
  }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkSession();
});
// Returning to a visible window need not trigger a visibility change.
window.addEventListener("focus", () => {
  if (decisionPage()) checkSession();
});
setInterval(checkSession, 30000);

function commit(command, after, version = account.version) {
  if (failed || outstanding) return false;
  outstanding++;
  document.body.inert = true;
  const reviewing = command.type === "reviewLeadership";
  if (reviewing) dialog.inert = true;
  else if (dialog.open) dialog.close();
  pending = request(account.base + "/commands", "POST", {
    version,
    command,
  })
    .then((result) => {
      if (reviewing || command.type === "cancelLeadership") {
        dialog.inert = false;
        document.body.inert = false;
        after?.(result);
        return;
      }
      channel.postMessage("workspace-update");
      account.version = result.version;
      s = result.state;
      document.body.inert = false;
      render();
      after?.();
    })
    .catch((error) => {
      if (["401", "404"].includes(error.message)) return lock();
      failed = true;
      dialog.close();
      main.innerHTML =
        '<article role="alert"><h2>Changes weren’t saved</h2><p>' +
        (error.message === "409"
          ? "Another tab saved changes first."
          : error.message === "403"
            ? "Permission denied. Check the current leader and approval status."
            : "Check the local server and workspace size.") +
        '</p><button onclick="location.reload()" class="primary">Reload saved work</button><button onclick="signOut()">Sign out</button></article>';
      $("header").replaceChildren();
    })
    .finally(() => {
      document.body.inert = false;
      dialog.inert = false;
      outstanding--;
      if (!outstanding && $("#saving")) $("#saving").textContent = "";
    });
  return false;
}
addEventListener("beforeunload", (event) => {
  if (outstanding && !failed) {
    event.preventDefault();
    event.returnValue = true;
  }
});
async function showMedia(event) {
  event.preventDefault();
  const link = event.currentTarget;
  if (link.pathname.endsWith("/recording")) {
    modal(
      "Sample audio",
      `<audio controls style="max-width:100%" src="${link.pathname}"></audio><p>Synthetic test tone</p>`,
    );
    const audio = dialog.querySelector("audio");
    dialog.addEventListener("close", () => audio.pause(), { once: true });
    return;
  }
  modal("Quote sheet", '<p id="sheet">Loading…</p>');
  const sheet = $("#sheet");
  try {
    const response = await fetch(link.href);
    if (!response.ok) throw new Error();
    sheet.textContent = await response.text();
  } catch {
    sheet.textContent = "Quote sheet unavailable.";
  }
}
async function signOut() {
  await pending;
  try {
    await request(account.base + "/logout", "POST", {});
    channel.postMessage("logout");
    lock();
  } catch (e) {
    if (["401", "404"].includes(e.message)) return lock();
    alert("Sign-out failed. Check the local server and try again.");
  }
}
function searchWorkspace() {
  modal(
    "Search workspace",
    field("Projects, agents, messages and notes", "query") +
      '<div id="results" aria-live="polite"></div>',
    "Search",
    (data) => {
      const results = $("#results");
      pending
        .then(() =>
          request(
            account.base + "/search?q=" + encodeURIComponent(data.get("query")),
          ),
        )
        .then((items) => {
          results.innerHTML =
            items.map((item) => "<p>" + esc(item) + "</p>").join("") ||
            "<p>No matches</p>";
        })
        .catch(() => (results.textContent = "Search unavailable."));
      return false;
    },
  );
}
function login() {
  main.innerHTML = `<article style="max-width:400px;margin:10vh auto"><div class="logo">${face()}Zoke</div><h1>Sign in</h1><p>Use your fictional account on this Mac.</p><form autocomplete="off"><label>Username<input required name="name" autocapitalize="none"></label><label>Password<input required type="password" name="password"></label><p role="alert"></p><button class="primary tile">Sign in</button></form></article>`;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await request(
        "/api/login",
        "POST",
        Object.fromEntries(new FormData(form)),
      );
      form.reset();
      channel.postMessage("login");
      location.reload();
    } catch (e) {
      $("[role=alert]").textContent =
        e.message === "401"
          ? "Check your username and password."
          : "Local server unavailable.";
    }
  };
}
async function boot() {
  if (location.protocol === "file:") {
    main.textContent =
      "Start Zoke with npm start and open http://127.0.0.1:4371/";
    return;
  }
  try {
    const session = await request("/api/session");
    const { state, ...info } = await request(session.base + "/state");
    account = info;
    s = state;

    setTimeout(lock, Math.max(0, account.expires - Date.now()));
    render();
    if (location.hash === "#start") {
      welcome();
      history.replaceState(null, "", location.pathname);
    }
  } catch (e) {
    if (e.message === "401") login();
    else
      main.innerHTML =
        '<article>Workspace unavailable. <button onclick="location.reload()">Retry</button></article>';
  }
}
boot();
