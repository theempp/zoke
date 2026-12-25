import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  MessageSquare,
  FolderKanban,
  Settings2,
  Search,
  Minus,
  Square,
  Copy,
  Trash2,
  RotateCcw,
  Upload,
  CheckCheck,
  Pencil,
  Bot,
  FolderOpen,
  Boxes,
  ListFilter,
  ArrowLeft,
} from "lucide-react";
import { MotionConfig } from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  AtSign,
  Slash,
  Orbit,
  Users,
  Folder,
  Activity,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  X,
  Paperclip,
  Scan,
  Image as ImageIcon,
} from "lucide-react";
import {
  House,
  CalendarDays,
  LayoutGrid,
  FolderClosed,
  UsersRound,
  Lightbulb,
  Layers3,
} from "lucide-react";
import Plan from "./ui/2127";
import Calls from "./ui/20123";
import { AgentTrace } from "./ui/26968";
import { zoke, call, Settings } from "./desktop";

const kinds = ["Agents", "Teams", "Skills", "Resources", "Projects"];
const names = [
  "Dragon",
  "Bunny",
  "Fox",
  "Crocodile",
  "Mammoth",
  "Triceratops",
  "Rook",
  "Clover",
];
const efforts = ["Low", "Medium", "High"];
const phases = ["Queued", "Running", "Review", "Approved"];
const stateOf = (x) => (x.error ? "Failed" : x.paused ? "Paused" : phases[x.stage]);
const workspacePages = ["Home", "Projects", "Reviews", "Team", "Schedule"];
const primary = ["quick", ...workspacePages.slice(1)];
const extra = [
  "Agents",
  "Teams",
  "Folders",
  "Skills",
  "Resources",
  "Runs",
  "Approvals",
  "Settings",
];
const pages = {
  quick: House,
  Home: House,
  Projects: Layers3,
  Reviews: CheckCheck,
  Team: UsersRound,
  Schedule: CalendarDays,
  Agents: Bot,
  Teams: Users,
  Folders: Folder,
  Skills: Boxes,
  Resources: FolderOpen,
  Runs: Activity,
  Approvals: CheckCheck,
  Settings: Settings2,
};
const label = (k) =>
  ({
    quick: "Home",
    Folders: "Project folders",
    Approvals: "Run reviews",
    Teams: "Manage teams",
  })[k] || k;
const singular = (k) => k.slice(0, -1).toLowerCase();

const portrait = (n = 0, size = 36) => (
  <span
    aria-hidden="true"
    className="plush"
    style={{
      width: size,
      height: size,
      backgroundPosition: ((31 + n * 80) / 944) * 100 + "% 94%",
    }}
  />
);
const art = (n, label = "Project evidence") => (
  <div
    role="img"
    aria-label={label}
    className="art"
    style={{ backgroundImage: typeof n === "string" ? `url("${n}")` : "var(--p" + (n ?? 12) + ")" }}
  />
);
function Button({ icon: Icon, children, ...props }: any) {
  return (
    <button type="button" {...props}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}
function App({ snap, live, update }) {
  const { data, prefs } = snap;
  const runs = snap.runs.map((r) => (live[r.id] && r.stage === 1 ? { ...r, output: live[r.id] } : r));
  const [chosenProject, setProject] = useState(prefs.project),
    [chosenRecipient, setRecipient] = useState(prefs.recipient);
  // Anything chosen earlier may have been deleted or lost access, so fall back to something valid.
  const project = (data.Projects.find((p) => p.id === chosenProject) || data.Projects[0]).id;
  const allowed = (id, inProject = project) => (data.Teams.find((x) => x.id === id)?.Agents || [id]).every((a) => snap.access[inProject]?.includes(a));
  const everyone = [...data.Agents, ...data.Teams];
  const recipient = everyone.some((x) => x.id === chosenRecipient) && allowed(chosenRecipient) ? chosenRecipient : snap.leads[project];
  const [screen, setScreen] = useState("quick"),
    [focus, setFocus] = useState(""),
    [tab, setTab] = useState("Plan"),
    [event, setEvent] = useState(0),
    [compare, setCompare] = useState(false);
  const [drafts, setDrafts] = useState(prefs.drafts),
    [attach, setAttach] = useState(prefs.attach),
    [tools, setTools] = useState(prefs.tools),
    [popup, setPopup] = useState(""),
    [query, setQuery] = useState(""),
    [option, setOption] = useState(0);
  const catalog = snap.models || [];
  const savedPick = prefs.defaults?.[prefs.recipient] || {};
  const [choice, setChoice] = useState({ model: savedPick.model || "Auto", effort: savedPick.effort || "Medium" });
  const chosen = catalog.find((m) => m.id === choice.model) || catalog[0] || { id: "Auto", effort: true };
  const model = chosen.id, effort = choice.effort;
  const [panel, setPanel] = useState(""),
    [edit, setEdit] = useState(null),
    [entry, setEntry] = useState(null),
    [notice, setNotice] = useState(""),
    [filtered, filter] = useState(false);
  const dialog = useRef(null),
    origin = useRef(null),
    input = useRef(null);
  const [asking, setAsking] = useState(null),
    [note, setNote] = useState(null),
    [dropping, setDropping] = useState(false);
  const [search, setSearch] = useState(""),
    [browse, setBrowse] = useState(""),
    [zoomed, setZoomed] = useState(false);
  const [menu, setMenu] = useState(false),
    [subview, setSubview] = useState("All"),
    [pageBefore, setPageBefore] = useState("Runs");
  const latest = useRef(null);
  const [frameReady, setFrameReady] = useState(false);
  useEffect(() => {
    const saved = prefs.defaults?.[recipient] || {};
    setChoice({ model: saved.model || "Auto", effort: saved.effort || "Medium" });
    setPopup("");
  }, [recipient]);
  async function act(method, args?, done?) {
    try {
      const value = await call(method, args);
      if (done) msg(done);
      return value ?? true;
    } catch (error) {
      msg(error.message);
    }
  }
  // Typed text is saved shortly after each pause, and at once when the window closes.
  const typed = useRef({ drafts, attach, tools });
  typed.current = { drafts, attach, tools };
  const saveTyped = () => call("prefs", { change: typed.current }).catch(() => {});
  useEffect(() => {
    const timer = setTimeout(saveTyped, 300);
    return () => clearTimeout(timer);
  }, [drafts, attach, tools]);
  useEffect(() => zoke.on("flush", async () => {
    frame.current?.contentWindow?.postMessage({ kind: "keep" }, "*");
    await saveTyped();
    setTimeout(() => zoke.flushed(), 60);
  }), []);
  useEffect(() => {
    if (project !== prefs.project || recipient !== prefs.recipient) call("prefs", { change: { project, recipient } }).catch(() => {});
  }, [project, recipient]);
  const frame = useRef(null);
  const msg = (s) => setNotice(s);
  const menuBox = useRef(null);
  function post(message) {
    frame.current?.contentWindow?.postMessage(message, "*");
  }
  useEffect(() => {
    if (frameReady) post({ kind: "data", data: snap });
  }, [snap, frameReady]);
  useEffect(() => zoke.on("typing", (m) => post({ kind: "typing", ...m })), []);
  useEffect(() => {
    function receive(e) {
      if (e.source !== frame.current?.contentWindow) return;
      const message = e.data;
      latest.current(message);
    }
    function closeMenu() {
      setMenu(false);
    }
    function dismiss(e) {
      if (!menuBox.current?.contains(e.target)) setMenu(false);
    }
    window.addEventListener("message", receive);
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("blur", closeMenu);
    return () => {
      window.removeEventListener("message", receive);
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("blur", closeMenu);
    };
  }, []);

  // The workspace pages may ask for these changes and nothing else.
  const FRAME = ["approve", "undo", "requestChanges", "seen", "message", "saveItem", "coordinator", "saveSchedule", "cancelSchedule", "restoreSchedule", "runSchedule", "board"];
  latest.current = async (m) => {
    if (m?.kind === "ready") setFrameReady(true);
    if (m?.kind === "loaded" && workspacePages.includes(screen)) post({ kind: "visit", name: screen });
    if (m?.kind === "section" && workspacePages.includes(m.name) && m.name !== "Home") setScreen((current) => (workspacePages.includes(current) ? m.name : current));
    if (m?.kind === "call" && FRAME.includes(m.method)) {
      try {
        const value = await call(m.method, m.args);
        // Let the fresh state reach the frame before its request resolves.
        setTimeout(() => post({ kind: "done", n: m.n, value }), m.method === "board" ? 0 : 60);
      } catch (error) {
        msg(error.message);
        post({ kind: "done", n: m.n, error: true });
      }
    }
    if (m?.kind === "openRun" && runs.some((r) => r.id === m.id)) show(m.id);
    if (m?.kind === "open" && extra.includes(m.screen)) {
      navigate(m.screen);
      if (m.item) setBrowse(m.item);
    }
    if (m?.kind === "compose" && data.Projects.some((p) => p.id === m.project)) {
      if (m.attach) {
        const ids = lookup("Projects", m.project).Resources, k = m.project + "/" + m.agent;
        setAttach((old) => ({ ...old, [k]: [...new Set([...(old[k] || []), ...ids])] }));
      }
      if (!allowed(m.agent, m.project)) msg("That agent isn't on this project's team.");
      thread(m.agent, m.project);
    }
  };
  useEffect(() => zoke.on("open", (id) => latest.current({ kind: "openRun", id })), []);
  useEffect(() => zoke.on("notice", (text) => msg(text)), []);

  const tileRefs = useRef([]);
  function navigate(dest) {
    if (dest === "work" && screen !== "work") setPageBefore(screen);
    setScreen(dest);
    if (workspacePages.includes(dest)) post({ kind: "visit", name: dest });
    setSearch("");
    setBrowse("");
    setEdit(null);
    setEntry(null);
    setZoomed(false);
    setPopup("");
    setMenu(false);
    setNote(null);
    setSubview("All");
    filter(false);
    window.scrollTo(0, 0);
  }
  function pause(x) {
    act(x.paused || x.error ? "retry" : "pause", { id: x.id });
  }
  function backToTiles() {
    setZoomed(false);
    requestAnimationFrame(() => tileRefs.current[entry?.portrait]?.focus());
  }
  useEffect(() => {
    document.title =
      "Zoke · " +
      (screen === "work" ? "Run details" : label(screen));
  }, [screen]);
  useEffect(() => {
    if (!zoomed) return;
    function keys(e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        setEntry((old) => ({
          ...old,
          portrait: (old.portrait + (e.key === "ArrowRight" ? 1 : 7)) % 8,
        }));
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [zoomed]);
  function portraits() {
    function tile(i) {
      return (
        <button
          type="button"
          key={names[i]}
          ref={(b) => { tileRefs.current[i] = b; }}
          aria-pressed={entry.portrait === i}
          aria-label={names[i]}
          onClick={() => {
            setEntry({ ...entry, portrait: i });
            setZoomed(true);
          }}
        >
          {portrait(i, zoomed ? 34 : 49)}
          {!zoomed && <small>{names[i]}</small>}
        </button>
      );
    }
    return (
      <fieldset>
        <legend>Portrait</legend>
        {zoomed && (
          <>
            <div className="row split">
              <Button
                icon={ChevronLeft}
                aria-label="Previous portrait"
                onClick={() =>
                  setEntry({ ...entry, portrait: (entry.portrait + 7) % 8 })
                }
              />
              <div>
                {portrait(entry.portrait, 94)}
                <strong className="caption">{names[entry.portrait]}</strong>
              </div>
              <Button
                icon={ChevronRight}
                aria-label="Next portrait"
                onClick={() =>
                  setEntry({ ...entry, portrait: (entry.portrait + 1) % 8 })
                }
              />
            </div>
            <Button onClick={backToTiles}>All portraits</Button>
          </>
        )}
        <div className="portraits">{names.map((_, i) => tile(i))}</div>
      </fieldset>
    );
  }

  const allPeople = everyone;
  const who = allPeople.find((x) => x.id === recipient);
  const lookup = (kind, id) => data[kind].find((x) => x.id === id);
  const key = project + "/" + recipient,
    draft = drafts[key] || "",
    files = (attach[key] || []).filter((id) => lookup("Resources", id)),
    tool = tools[key] || "Think";
  const selected = runs.find((x) => x.id === focus);
  const current = runs.filter(
    (x) => x.project === project && x.recipient === recipient && x.custom,
  );
  const visible = runs.filter((x) => !filtered || x.project === project);
  const status = selected ? stateOf(selected) : "";
  function choose(id) {
    setRecipient(id);
    setPopup("");
  }
  function change(text) {
    setDrafts((old) => ({ ...old, [key]: text }));
    const match = text.match(/(?:^|\s)([@/])([^\s]*)$/);
    setPopup(match ? (match[1] === "@" ? "files" : "tools") : "");
    setQuery(match?.[2] || "");
    setOption(0);
  }
  function toggleFile(id) {
    setAttach((old) => ({
      ...old,
      [key]: files.includes(id)
        ? files.filter((x) => x !== id)
        : [...files, id],
    }));
  }
  function pick(value) {
    if (popup === "files") toggleFile(value.id);
    else setTools((old) => ({ ...old, [key]: value.id }));
    setDrafts((old) => ({
      ...old,
      [key]: draft.replace(/(?:^|\s)[@/][^\s]*$/, "").trimEnd(),
    }));
    setPopup("");
    input.current?.focus();
  }
  async function send() {
    if (!draft.trim()) return;
    const at = key;
    const id = await act("send", { prompt: draft, project, recipient, files, tool, model, effort: chosen.effort ? effort : "Medium" });
    if (!id) return;
    setFocus(id);
    setFeedFilter("All");
    setDrafts((old) => ({ ...old, [at]: "" }));
    setAttach((old) => ({ ...old, [at]: [] }));
    setPopup("");
  }
  function show(id) {
    setFocus(id);
    setCompare(false);
    setEvent(0);
    setTab("Plan");
    navigate("work");
    if (runs.find((r) => r.id === id)?.unread) call("seen", { id }).catch(() => {});
  }
  const move = (id, method, done?) => act(method, { id }, done);
  // Anything that can't be undone is confirmed first.
  function confirm(title, body, action, run) {
    openPanel(title);
    setAsking({ body, action, run });
  }
  function openPanel(name) {
    if (!panel) origin.current = document.activeElement;
    setAsking(null);
    setPanel(name);
  }
  function closePanel() {
    setPanel("");
    setAsking(null);
  }
  useEffect(() => {
    if (panel && !dialog.current.open) dialog.current.showModal();
    if (!panel && dialog.current.open) {
      dialog.current.close();
      origin.current?.focus();
    }
  }, [panel]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), Math.max(2600, notice.length * 70));
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    function shortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (panel) return;
        navigate("quick");
        requestAnimationFrame(() => input.current?.focus());
      }
      if (e.key === "Escape" && !panel) {
        if (menu) setMenu(false);
        else if (popup) setPopup("");
        else if (zoomed) backToTiles();
        else if (edit) {
          setEdit(null);
          setEntry(null);
        } else if (screen === "work") navigate("Runs");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [
    panel,
    popup,
    screen,
    zoomed,
    edit,
    entry?.portrait,
    menu,
  ]);
  function startEdit(kind, item?) {
    const extras = {
      Agents: { portrait: 0, Skills: [], Resources: [] },
      Teams: { Agents: [], Skills: [], Resources: [] },
      Projects: { Teams: [], Resources: [] },
    };
    setEntry(item ? { ...item } : { name: "", detail: "", ...extras[kind] });
    setZoomed(false);
    setEdit(kind);
  }
  async function save(e) {
    e.preventDefault();
    const saved = await act("saveItem", { kind: edit, item: entry }, entry.name.trim() + " saved");
    if (!saved) return;
    setBrowse(saved.id);
    setSearch("");
    setEntry(null);
    setEdit(null);
  }
  function remove(kind, x) {
    confirm("Delete " + x.name + "?", kind === "Projects" ? "It leaves your lists and its scheduled runs are cancelled. Past runs stay in Runs." : "It's removed from every agent, team and project that uses it. Past runs keep its name.", "Delete", async () => {
      if (await act("deleteItem", { kind, id: x.id }, x.name + " deleted")) setBrowse("");
    });
  }
  async function addFiles(picked?) {
    const r = picked || (await act("pickFiles"));
    if (!r?.added) return;
    if (r.problems.length) msg(r.problems.join(" "));
    else if (r.added.length) msg(r.added.length + (r.added.length === 1 ? " file added" : " files added"));
    return r.added;
  }
  useEffect(() => {
    const over = (e) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); setDropping(true); } };
    const leave = (e) => { if (!e.relatedTarget) setDropping(false); };
    const drop = async (e) => {
      e.preventDefault();
      setDropping(false);
      if (!e.dataTransfer?.files.length) return;
      const ids = await addFiles(await zoke.dropFiles([...e.dataTransfer.files]).then((r) => (r.ok ? r.value : (msg(r.error.message), null))));
      if (ids?.length && screen === "quick") setAttach((old) => ({ ...old, [key]: [...new Set([...(old[key] || []), ...ids])] }));
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [screen, key]);
  function editor() {
    return (
      <form className="editor" onSubmit={save}>
        <label>
          Name
          <input
            autoFocus
            required
            maxLength={80}
            value={entry.name}
            onChange={(e) => setEntry({ ...entry, name: e.target.value })}
          />
        </label>
        <label>
          {edit === "Agents" ? "Role" : "Description"}
          <textarea
            value={entry.detail}
            maxLength={2000}
            onChange={(e) => setEntry({ ...entry, detail: e.target.value })}
          />
        </label>
        {edit === "Agents" && portraits()}
        {["Agents", "Teams", "Skills", "Resources"]
          .filter((k) => Array.isArray(entry[k]))
          .map((k) => (
            <fieldset key={k}>
              <legend>
                {k}
                {k === "Agents" ? " · Choose at least one" : k === "Teams" ? " · Leave empty to let every agent work here" : ""}
              </legend>
              {data[k].map((x) => (
                <label className="check" key={x.id}>
                  <input
                    type="checkbox"
                    checked={entry[k].includes(x.id)}
                    onChange={(e) =>
                      setEntry({
                        ...entry,
                        [k]: e.target.checked
                          ? [...entry[k], x.id]
                          : entry[k].filter((y) => y !== x.id),
                      })
                    }
                  />
                  {x.name}
                </label>
              ))}
            </fieldset>
          ))}
        <div className="row">
          <button
            className="primary"
            type="submit"
            disabled={
              !entry.name.trim() || (edit === "Teams" && !entry.Agents.length)
            }
          >
            Save{" "}
            {edit === "Resources"
              ? "resource"
              : edit.slice(0, -1).toLowerCase()}
          </button>
          <Button
            onClick={() => {
              setEntry(null);
              setEdit(null);
            }}
          >
            Cancel
          </Button>
        </div>
      </form>
    );
  }
  // Steps come from the run's own record, in the order they happened.
  const steps = selected?.steps || [];
  const events = steps.map((s) => [s.label, s.category, s.command, s.output]);
  const planTasks = ["Check project access", "Read project context", "Write the draft", "Submit for review"].map((title, i) => {
    const done = steps.find((s) => s.label === title), next = selected?.stage === 1 && i === steps.length;
    return {
      id: String(i), title, description: done?.output || ["Zoki checks who may work here.", "Gather the assigned skills and files.", "The agent writes the result.", "You decide what happens next."][i],
      status: done ? "completed" : next && selected.error ? "failed" : next && selected.paused ? "need-help" : next ? "in-progress" : "pending",
      priority: "medium", level: 0, dependencies: [], subtasks: [],
    };
  });
  const callList = events.map(([name, category, command, output], i) => ({ tool_call_id: String(i), tool_name: name, tool_category: category, integration_name: category, message: name, inputs: { command }, output }));
  const total = Math.max(1, steps.at(-1)?.end || 0);
  const spans = steps.map((s, i) => ({ id: String(i), label: s.label, start: s.start, end: Math.max(s.end, s.start + total / 60), detail: s.output, status: s.status, kind: "tool" }));
  function stageActions(x) {
    return (
      <>
        <div className="row actions">
          {x.stage === 0 && !x.go && <Button className="primary" onClick={() => move(x.id, "start")}>Start</Button>}
          {x.stage === 0 && x.wait?.includes("Settings") && <Button className="primary" onClick={() => navigate("Settings")}>Open Settings</Button>}
          {x.stage === 1 && <Button className={x.paused || x.error ? "primary" : ""} onClick={() => pause(x)}>{x.paused || x.error ? "Try again" : "Pause"}</Button>}
          {x.stage === 2 && <Button className="primary" icon={Check} onClick={() => move(x.id, "approve", "Approved")}>Approve draft</Button>}
          {x.stage === 2 && <Button icon={Pencil} aria-expanded={note != null} onClick={() => setNote(note == null ? "" : null)}>Request changes</Button>}
          {x.stage === 3 && <Button className="primary" onClick={() => move(x.id, "undo", "Approval undone")}>Undo approval</Button>}
          {x.output && <Button icon={Copy} onClick={() => navigator.clipboard.writeText(x.output).then(() => msg("Copied"), () => msg("Couldn't copy. Select the text instead."))}>Copy</Button>}
          {lookup("Projects", x.project) && owner(x) && (
            <Button icon={Paperclip} onClick={() => { setAttach((old) => ({ ...old, [x.project + "/" + x.recipient]: x.files.filter((id) => lookup("Resources", id)) })); thread(x.recipient, x.project); }}>Discuss draft</Button>
          )}
          {!(x.stage === 1 && !x.paused && !x.error) && (
            <Button icon={Trash2} aria-label="Delete run" title="Delete run" onClick={() => confirm("Delete this run?", "The request, draft and steps are removed from this PC. This can't be undone.", "Delete run", async () => { if (await act("deleteRun", { id: x.id }, "Run deleted")) navigate("Runs"); })} />
          )}
        </div>
        {x.stage === 2 && note != null && (
          <form className="changes" onSubmit={async (e) => { e.preventDefault(); if (await act("requestChanges", { id: x.id, note }, "Changes requested")) setNote(null); }}>
            <textarea autoFocus aria-label="What should change?" placeholder="What should change?" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="primary" type="submit" disabled={!note.trim()}>Send request</button>
          </form>
        )}
      </>
    );
  }
  function activity() {
    return (
      <section className="activity" aria-label="Run activity">
        <div className="tabs">
          {["Plan", "Tool calls", "Trace"].map((t) => (
            <Button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>
              {t}
            </Button>
          ))}
        </div>
        {tab === "Plan" && (
          <>
            <div className="context">
              <p>
                <b>Assigned to</b>{" "}
                {selected.workers?.join(", ") ||
                  selected.names.owner}
              </p>
              <p>
                <b>Settings</b> {selected.model} · {selected.effort || "Medium"}{" "}
                · {selected.tool}
              </p>
              {!!selected.skills?.length && (
                <p>
                  <b>Skills</b>{" "}
                  {selected.skills
                    .map((id) => lookup("Skills", id)?.name || "Deleted skill")
                    .join(", ")}
                </p>
              )}
              {!!selected.files.length && (
                <p>
                  <b>Resources</b>{" "}
                  {selected.files
                    .map((id) => lookup("Resources", id)?.name || "Deleted file")
                    .join(", ")}
                </p>
              )}
              {selected.attempts.filter((a) => a.provider).slice(-1).map((a) => (
                <p key="attempt">
                  <b>Last attempt</b> {a.outcome} · {a.model} · {Math.max(1, Math.round(a.ms / 1000))} s
                </p>
              ))}
            </div>
            <Plan
              key={selected.id + status + steps.length}
              done={selected.stage >= 2}
              runTasks={planTasks}
            />
          </>
        )}
        {tab === "Tool calls" &&
          (events.length ? (
            <Calls
              defaultExpanded
              toolCalls={callList}
              renderContent={(x) => (
                <pre>{typeof x === "string" ? x : JSON.stringify(x)}</pre>
              )}
            />
          ) : (
            <p>No activity recorded yet.</p>
          ))}
        {tab === "Trace" &&
          (events.length ? (
            <>
              <div className="trace">
                <AgentTrace
                  key={selected.id + events.length}
                  runId={selected.title}
                  model={selected.model}
                  spans={spans}
                  autoPlay={false}
                  defaultTime={total}
                  duration={total}
                  onSpanSelect={(x) => setEvent(Number(x.id))}
                />
              </div>
              <p>{events[event]?.[3] || events[0][3]}</p>
            </>
          ) : (
            <p>No trace recorded yet.</p>
          ))}
      </section>
    );
  }
  function evidence() {
    const x = selected;
    const pictures = x.files.map((id) => lookup("Resources", id)).filter((r) => r?.file?.mime.startsWith("image/"));
    return (
      <section className="evidence">
        <div className="row split">
          <span className="status">{status}</span>
          {pictures.length > 1 && (
            <Button icon={Scan} onClick={() => setCompare(!compare)} aria-pressed={compare}>Compare images</Button>
          )}
        </div>
        <h2>{x.title}</h2>
        {!!pictures.length && (
          <div className={"proof " + (compare && pictures.length > 1 ? "pair" : "")}>
            {pictures.slice(0, compare ? 2 : 1).map((r) => (
              <figure key={r.id}>
                {art("files/" + r.id, r.name)}
                <figcaption>{r.name}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {!pictures.length && !x.output && <div className="proof"><figure>{art(x.art, "")}<figcaption>{x.names.project}</figcaption></figure></div>}
        {(x.error || x.wait || x.note) && <p role="status" className="runnote">{x.error?.message || x.wait || x.note}</p>}
        {x.changes && <p className="runnote"><b>Requested changes</b> {x.changes.note}</p>}
        {x.output ? <div className="draftText" tabIndex={0} aria-label="Draft">{x.output}</div> : x.stage === 1 && !x.error && !x.paused && <p className="working">Working…</p>}
        {stageActions(x)}
      </section>
    );
  }
  const options =
    popup === "files"
      ? data.Resources
      : popup === "tools"
        ? ["Build", "Think", "Code", "Review"].map((id) => ({ id, name: id }))
        : [];
  const matches = options.filter((x) =>
    x.name.toLowerCase().includes(query.toLowerCase()),
  );
  const [feedFilter, setFeedFilter] = useState("All");
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [spot, setSpot] = useState(0);
  function memberStrip() {
    return (
      <div className="members" aria-label="Switch agents">
        {data.Agents.map((person) => (
          <Button
            key={person.id}
            title={allowed(person.id) ? person.detail : "Not on this project's team"}
            disabled={!allowed(person.id)}
            aria-label={person.name}
            aria-pressed={recipient === person.id}
            onClick={() => {
              choose(person.id);
            }}
          >
            {avatar(person, 32)}
            <span>{person.name}</span>
          </Button>
        ))}
      </div>
    );
  }
  function updates() {
    const list = runs.filter(
      (x) => feedFilter === "All" || stateOf(x) === feedFilter,
    );
    return (
      <section className="updates" aria-label="Work updates">
        <div className="upHead">
          <h2>While you were away</h2>
          <div className="row">
            {["All", "Running", "Review"].map((status) => (
              <Button
                key={status}
                aria-pressed={feedFilter === status}
                onClick={() => setFeedFilter(status)}
              >
                {status}
              </Button>
            ))}
          </div>
        </div>
        <div className="updateRows">
          {list.map((x) => (
            <Button key={x.id} className="update" onClick={() => show(x.id)}>
              {avatar(owner(x), 34)}
              <span>
                <strong>{x.title}</strong>
                <small>
                  {x.names.owner} · {lookup("Projects", x.project)?.name || x.names.project}
                </small>
              </span>
              <span className="state">{stateOf(x)}</span>
              <ChevronRight size={16} />
            </Button>
          ))}
          {!list.length && <p>{runs.length ? "No matching work." : "Nothing yet. Finished work shows up here."}</p>}
        </div>
      </section>
    );
  }
  const starters = ["Write a brief for " + lookup("Projects", project).name, "Summarize the project files", "List what this project still needs"];
  function homeView() {
    const hourglass = (
      <Button
        className="toggleUpdates"
        aria-expanded={updatesOpen}
        onClick={() => setUpdatesOpen(!updatesOpen)}
        icon={Activity}
      >
        {updatesOpen ? "Hide updates" : "While you were away"}
        <span>{waiting.length} for review</span>
        {updatesOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </Button>
    );
    const review = waiting[spot % Math.max(1, waiting.length)];
    return (
      <main className="landscape refinedHome">
        <div className="refinedPanel">
          {quick()}
          <div className="upNext">
            {hourglass}
            {updatesOpen
              ? updates()
              : review && (
                  <div className="reviewPeek">
                    <Button onClick={() => show(review.id)}>
                      {art(review.art)}
                      <span>
                        <small>{review.names.owner} · Ready for review</small>
                        <strong>{review.title}</strong>
                      </span>
                      <ArrowUpRight size={17} />
                    </Button>
                    {waiting.length > 1 && (
                      <Button
                        aria-label="Next review"
                        onClick={() => setSpot(spot + 1)}
                        icon={ChevronRight}
                      />
                    )}
                  </div>
                )}
          </div>
        </div>
      </main>
    );
  }

  function quick() {
    return (
      <section
        className={"quick " + (current.length ? "threaded" : "")}
        aria-label="Home chat"
      >
        <div className="quickcard">
          {folderBanner()}
          <div className="inlineRoster">{memberStrip()}</div>
          <div className="quickbody">
            <div className="writing">
              <div className="row split conversation">
                <div className="row">
                  {avatar(who, 48)}
                  <div>
                    <strong>
                      {current.length ? "Conversation" : "New conversation"}
                    </strong>
                    <small>
                      {who?.name} · {who?.detail}
                    </small>
                  </div>
                </div>
                <Button
                  icon={ChevronDown}
                  aria-label="Choose recipient"
                  aria-expanded={popup === "people"}
                  onClick={() => setPopup(popup === "people" ? "" : "people")}
                />
              </div>
              {popup === "people" && (
                <div className="people">
                  {allPeople.map((x) => (
                    <Button
                      key={x.id}
                      aria-pressed={x.id === recipient}
                      disabled={!allowed(x.id)}
                      onClick={() => {
                        choose(x.id);
                        input.current?.focus();
                      }}
                    >
                      {x.portrait == null ? (
                        <Users size={17} />
                      ) : (
                        portrait(x.portrait, 27)
                      )}
                      {x.name}
                    </Button>
                  ))}
                </div>
              )}
              {!!current.length && (
                <div className="messages" ref={(el) => { if (el && el.dataset.n !== current[0].id + current[0].stage) { el.dataset.n = current[0].id + current[0].stage; el.scrollTop = el.scrollHeight; } }}>
                  {[...current].reverse().map((r) => (
                    <div key={r.id}>
                      <p className="message">{r.prompt}</p>
                      {r.output && <p className="answer">{r.output}</p>}
                      {(r.error || r.wait || r.note) && <p className="runnote" role="status">{r.error?.message || r.wait || r.note}</p>}
                      <div className="row">
                      <Button
                        className="runlink"
                        icon={Activity}
                        onClick={() => show(r.id)}
                      >
                        {stateOf(r)} · Open run <ArrowUpRight size={14} />
                      </Button>
                      {r.stage === 1 && <Button className="runlink" onClick={() => pause(r)}>{r.paused || r.error ? "Try again" : "Pause"}</Button>}
                      {r.stage === 0 && r.wait?.includes("Settings") && <Button className="runlink" onClick={() => navigate("Settings")}>Open Settings</Button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
              >
                {!!files.length && (
                  <div className="row files">
                    {files.map((id) => (
                      <Button
                        key={id}
                        icon={Paperclip}
                        aria-label={"Remove " + lookup("Resources", id)?.name}
                        onClick={() => toggleFile(id)}
                      >
                        {lookup("Resources", id)?.name}
                        <X size={13} />
                      </Button>
                    ))}
                  </div>
                )}
                <textarea
                  ref={input}
                  aria-label="Your prompt"
                  maxLength={20000}
                  aria-controls={options.length ? "quick-options" : undefined}
                  value={draft}
                  rows={3}
                  placeholder="Type @ for files or / for tools…"
                  onChange={(e) => change(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      options.length &&
                      ["ArrowDown", "ArrowUp"].includes(e.key)
                    ) {
                      e.preventDefault();
                      setOption(
                        (option +
                          (e.key === "ArrowDown" ? 1 : -1) +
                          matches.length) %
                          Math.max(matches.length, 1),
                      );
                    }
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      if (options.length) {
                        if (matches[option]) pick(matches[option]);
                      } else send();
                    }
                  }}
                />
                <div className="row composebar">
                  <Button
                    icon={AtSign}
                    aria-label="Attach files"
                    aria-expanded={popup === "files"}
                    onClick={() => {
                      setPopup(popup === "files" ? "" : "files");
                      setQuery("");
                      setOption(0);
                    }}
                  />
                  <Button
                    icon={Slash}
                    aria-label="Choose tool"
                    aria-expanded={popup === "tools"}
                    onClick={() => {
                      setPopup(popup === "tools" ? "" : "tools");
                      setQuery("");
                      setOption(0);
                    }}
                  >
                    {tool}
                  </Button>
                  <span className="grow" />
                  <Button icon={Lightbulb} aria-label="Suggestions" aria-expanded={popup === "ideas"} onClick={() => setPopup(popup === "ideas" ? "" : "ideas")} />
                  <div className="modelMenu">
                    <Button
                      className="modelPick"
                      title="Choose a model"
                      aria-label="Choose a model"
                      aria-expanded={popup === "model"}
                      icon={Orbit}
                      onClick={() => {
                        setPopup(popup === "model" ? "" : "model");
                        setQuery("");
                        setOption(0);
                      }}
                    >
                      {model}
                      {chosen.effort ? " · " + effort : ""}
                      <ChevronDown size={14} />
                    </Button>
                    {popup === "model" && (
                      <div className="palette modelList" role="listbox" aria-label="Model and effort">
                        {chosen.effort && (
                          <div className="effortRow">
                            {efforts.map((level) => (
                              <Button
                                key={level}
                                aria-pressed={effort === level}
                                className={effort === level ? "highlight" : ""}
                                onClick={() => setChoice((old) => ({ ...old, effort: level }))}
                              >
                                {level}
                              </Button>
                            ))}
                          </div>
                        )}
                        {catalog.map((m) => (
                          <Button
                            key={m.id}
                            role="option"
                            aria-selected={m.id === model}
                            className={m.id === model ? "highlight" : ""}
                            onClick={() => setChoice((old) => ({ ...old, model: m.id }))}
                          >
                            {m.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    className="primary send"
                    type="submit"
                    aria-label="Send"
                    disabled={!draft.trim()}
                  >
                    <ArrowUp size={18} />
                  </button>
                </div>
                {!!options.length && (
                  <div className="palette" id="quick-options">
                    <strong>
                      {popup === "files"
                        ? "Attach a resource"
                        : "Choose how to work"}
                    </strong>
                    {matches.map((x, i) => (
                      <Button
                        key={x.id}
                        className={i === option ? "highlight" : ""}
                        icon={popup === "files" ? Paperclip : Slash}
                        onClick={() => pick(x)}
                      >
                        {x.name}
                        {files.includes(x.id) && <Check size={15} />}
                      </Button>
                    ))}
                    {!matches.length && <small>{popup === "files" && !data.Resources.length ? "No files yet" : "No matches"}</small>}
                    {popup === "files" && <Button icon={Upload} onClick={async () => { const ids = await addFiles(); if (ids) { setAttach((old) => ({ ...old, [key]: [...new Set([...(old[key] || []), ...ids])] })); setPopup(""); } }}>Add from this PC</Button>}
                  </div>
                )}
              </form>
              {popup === "ideas" && (
                <div className="suggestions">
                  {starters.map((s) => (
                    <Button
                      key={s}
                      icon={[ImageIcon, Scan, CheckCheck][starters.indexOf(s)]}
                      onClick={() => {
                        change(s);
                        input.current?.focus();
                      }}
                    >
                      {s}
                      <ArrowUpRight size={14} />
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }
  const waiting = runs.filter((x) => x.stage === 2);
  const owner = (x) => allPeople.find((a) => a.id === x.recipient);
  const selectedProject = lookup("Projects", project);
  const thread = (person, projectId = project) => {
    choose(person);
    setProject(projectId);
    navigate("quick");
    requestAnimationFrame(() => input.current?.focus());
  };
  const avatar = (person, size = 36) =>
    person?.portrait == null ? (
      <span className="teamicon" style={{ width: size, height: size }}>
        <Users size={size / 2} />
      </span>
    ) : (
      portrait(person.portrait, size)
    );
  function projectControl() {
    return (
      <label className="project">
        <Folder size={15} />
        <select
          aria-label="Current project"
          value={project}
          onChange={(e) => {
            setProject(e.target.value);
            setPopup("");
          }}
        >
          {data.Projects.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function navButton(k) {
    const Icon = pages[k],
      selectedPage = (screen === "work" ? "Runs" : screen) === k;
    return (
      <Button
        key={k}
        title={label(k)}
        aria-label={label(k)}
        icon={Icon}
        aria-current={selectedPage ? "page" : undefined}
        onClick={() => navigate(k)}
      >
        <span>{label(k)}</span>
      </Button>
    );
  }
  function folderBanner() {
    return (
      <label
        className="rootBanner"
        style={{ "--picture": "var(--p" + (selectedProject.art ?? 12) + ")" } as React.CSSProperties}
      >
        <span className="folderMark">
          <FolderClosed size={21} />
        </span>
        <span>
          <small>Root folder</small>
          <strong>{selectedProject.name}</strong>
        </span>
        <ChevronDown size={18} />
        <select
          aria-label="Root folder"
          value={project}
          onChange={(e) => {
            setProject(e.target.value);
            setPopup("");
          }}
        >
          {data.Projects.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function navigation() {
    return (
      <>
        <header className="topline">
          <a
            className="signature"
            href="index.html"
            aria-label="Go home"
            onClick={(event) => {
              event.preventDefault();
              navigate("quick");
            }}
          >
            zoke.
          </a>
          <div className="windowActions">
            {update.status === "ready" && (
              <button type="button" className="updateReady" title={"Restart to update to " + update.next} onClick={() => navigate("Settings")}>
                Update ready
              </button>
            )}
            <Button icon={Minus} aria-label="Minimize" title="Minimize" onClick={() => zoke.window("minimize")} />
            <Button icon={update.maximized ? Copy : Square} aria-label={update.maximized ? "Restore" : "Maximize"} title={update.maximized ? "Restore" : "Maximize"} onClick={() => zoke.window("maximize")} />
            <Button icon={X} aria-label="Close" title="Close" onClick={() => zoke.window("close")} />
          </div>
        </header>
        <nav ref={menuBox} className="navigator" aria-label="Pages">
          <div className="mainLinks">{primary.map(navButton)}</div>
          <Button
            className="launcher"
            title="All pages"
            aria-expanded={menu}
            aria-label="All pages"
            icon={LayoutGrid}
            onClick={() => setMenu(!menu)}
          >
            <span>All pages</span>
          </Button>
          {menu && (
            <div className="allPages">
              <div className="smallPrimary">{primary.map(navButton)}</div>
              {extra.map(navButton)}
            </div>
          )}
        </nav>
      </>
    );
  }

  function runLink(x, withArt = false) {
    return (
      <Button
        key={x.id}
        className={"task " + (withArt ? "illustrated" : "")}
        onClick={() => show(x.id)}
      >
        {withArt ? art(x.art) : avatar(owner(x), 35)}
        <span>
          <small>
            {x.names.owner} · {stateOf(x)}
          </small>
          <strong>{x.title}</strong>
        </span>
        <ChevronRight size={16} />
      </Button>
    );
  }

  function pageHeading(title, actions?) {
    return (
      <div className="pagehead">
        <h1>{title}</h1>
        <div className="row">{actions}</div>
      </div>
    );
  }
  function assignment(kind, x) {
    return ["Agents", "Teams", "Skills", "Resources"]
      .filter((k) => x[k]?.length)
      .map((k) => (
        <div className="assigned" key={k}>
          <h3>{k}</h3>
          <div className="row">
            {x[k].map((id) => {
              const linked = lookup(k, id);
              if (!linked) return null;
              return (
                <Button
                  key={id}
                  onClick={() => {
                    navigate(k === "Projects" ? "Folders" : k);
                    setBrowse(id);
                  }}
                >
                  {k === "Agents" ? avatar(linked, 26) : null}
                  {linked.name}
                  <ArrowUpRight size={13} />
                </Button>
              );
            })}
          </div>
        </div>
      ));
  }
  function preview(kind, x, size = 48) {
    if (kind === "Agents" || kind === "Teams") return avatar(x, size);
    if (kind === "Projects") return art(x.art, x.name);
    if (x.file?.mime.startsWith("image/")) return art("files/" + x.id, x.name);
    const Icon = pages[kind];
    return (
      <div className="symbol">
        <Icon size={size / 2} />
      </div>
    );
  }
  function detail(kind, x) {
    const related = runs.filter((r) =>
      kind === "Projects" ? r.project === x.id : r.recipient === x.id,
    );
    const uses = allPeople.filter((person) => person[kind]?.includes(x.id));
    return (
      <section className="profile">
        <div className="profilehead">
          {preview(kind, x, 72)}
          <div>
            <h2>{x.name}</h2>
            <p>{x.detail || (x.file ? x.file.mime + " · " + Math.max(1, Math.round(x.file.size / 1024)).toLocaleString("en") + " KB" : "No description yet.")}</p>
            {kind === "Skills" && x.packaged && <small>Package · skills/{x.package}</small>}
          </div>
        </div>
        <div className="row">
          <Button icon={Pencil} onClick={() => startEdit(kind, x)}>
            Edit {singular(kind)}
          </Button>
          {["Teams", "Agents"].includes(kind) && (
            <Button
              className="primary"
              icon={MessageSquare}
              onClick={() => thread(x.id)}
            >
              Open chat
            </Button>
          )}
          {kind === "Projects" && (
            <Button
              className="primary"
              onClick={() => thread(x.Teams[0] || recipient, x.id)}
            >
              Chat in project
            </Button>
          )}
          {kind === "Resources" && (
            <Button
              icon={Paperclip}
              className="primary"
              onClick={() => {
                if (!files.includes(x.id)) toggleFile(x.id);
                thread(recipient);
              }}
            >
              Use in Home
            </Button>
          )}
          {kind === "Skills" && (
            <Button
              className="primary"
              onClick={() => {
                navigate("Agents");
                setBrowse(data.Agents[0].id);
              }}
            >
              Manage agents
            </Button>
          )}
          {kind === "Skills" && (
            <label className="row">
              <input
                type="checkbox"
                checked={(prefs.globalSkills || []).includes(x.id)}
                onChange={(e) => act("globalSkill", { id: x.id, on: e.target.checked }, e.target.checked ? x.name + " is used by every agent" : x.name + " is no longer global")}
              />
              Use for every agent
            </label>
          )}
          {!x.packaged && (
            <Button icon={Trash2} onClick={() => remove(kind, x)}>
              Delete
            </Button>
          )}
        </div>
        {assignment(kind, x)}
        {!!uses.length && (
          <>
            <h3>Used by</h3>
            {uses.map((person) => (
              <Button
                key={person.id}
                onClick={() => {
                  navigate(person.Agents ? "Teams" : "Agents");
                  setBrowse(person.id);
                }}
              >
                {avatar(person, 26)}
                {person.name}
              </Button>
            ))}
          </>
        )}
        {kind === "Projects" && (
          <div className="timeline">
            <h3>Project timeline</h3>
            {phases.map((stage, i) => (
              <div key={stage}>
                <small>{stage}</small>
                {related.filter((r) => r.stage === i).map((x) => runLink(x))}
              </div>
            ))}
          </div>
        )}
        {kind !== "Projects" && !!related.length && (
          <>
            <h3>Recent work</h3>
            {related.map((x) => runLink(x))}
          </>
        )}
      </section>
    );
  }
  function library(kind) {
    const entries = data[kind].filter((x) =>
      (x.name + " " + x.detail).toLowerCase().includes(search.toLowerCase()),
    );
    const item = entries.find((x) => x.id === browse) || entries[0];
    const create = (
      <>
        {kind === "Resources" && <Button icon={Upload} onClick={async () => { const ids = await addFiles(); if (ids?.[0]) setBrowse(ids[0]); }}>Add files</Button>}
        <Button className="primary" icon={Plus} onClick={() => startEdit(kind)}>
          New {singular(kind)}
        </Button>
      </>
    );
    const searchBox = (
      <label className="finder">
        <Search size={15} />
        <input
          aria-label={"Search " + kind}
          placeholder={"Search " + kind.toLowerCase()}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setBrowse("");
          }}
        />
      </label>
    );
    if (edit)
      return (
        <main className="page">
          <section className="editpage">
            {pageHeading((entry.id ? "Edit " : "New ") + singular(edit))}
            {editor()}
          </section>
        </main>
      );
    const tiles = entries.map((x) => (
      <Button
        className="directory"
        key={x.id}
        aria-pressed={item?.id === x.id}
        onClick={() => setBrowse(x.id)}
      >
        {preview(kind, x, 40)}
        <span>
          <strong>{x.name}</strong>
          <small>{(x.detail || "").slice(0, 110)}{(x.detail || "").length > 110 ? "…" : ""}</small>
        </span>
        <ChevronRight size={16} />
      </Button>
    ));
    return (
      <main className={"page library " + kind}>
        {pageHeading(
          kind,
          <>
            {searchBox}
            {create}
          </>,
        )}
        {!item ? (
          <p>
            {data[kind].length ? "No matches. Change your search or create a new " + singular(kind) + "." : kind === "Resources" ? "No resources yet. Add files from this PC or write a note." : "Nothing here yet. Create your first " + singular(kind) + "."}
          </p>
        ) : (
          <div className="directoryLayout">
            <div
              className="directoryList"
              onKeyDown={(e) => {
                if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
                e.preventDefault();
                const next =
                  (entries.indexOf(item) +
                    (e.key === "ArrowDown" ? 1 : -1) +
                    entries.length) %
                  entries.length;
                setBrowse(entries[next].id);
                e.currentTarget.querySelectorAll("button")[next].focus();
              }}
            >
              {tiles}
            </div>
            {detail(kind, item)}
          </div>
        )}
      </main>
    );
  }
  function runPage() {
    if (screen === "work" && !selected)
      return (
        <main className="page">
          <p>This run is no longer available.</p>
          <Button onClick={() => navigate("Runs")}>Go to Runs</Button>
        </main>
      );
    if (screen === "work")
      return (
        <main className="page">
          <Button icon={ArrowLeft} onClick={() => navigate(pageBefore)}>
            Back to {label(pageBefore)}
          </Button>
          {pageHeading("Run details")}
          <div className="inspect">
            {evidence()}
            {activity()}
          </div>
        </main>
      );
    const reviews = screen === "Approvals";
    const pool = visible.filter((x) => !reviews || x.stage >= 2);
    const match = pool.filter(
      (x) => subview === "All" || stateOf(x) === subview,
    );
    return (
      <main className="page">
        {pageHeading(
          label(screen),
          <>
            <Button
              icon={ListFilter}
              aria-pressed={filtered}
              onClick={() => filter(!filtered)}
            >
              {filtered ? selectedProject.name : "All projects"}
            </Button>
            {projectControl()}
            <Button
              icon={Plus}
              className="primary"
              onClick={() => navigate("quick")}
            >
              New run
            </Button>
          </>,
        )}
        <>
            <div className="row switcher">
              {[
                "All",
                ...(reviews ? phases.slice(2) : [...phases, "Paused", "Failed"]),
              ].map((t) => (
                <Button
                  key={t}
                  aria-pressed={t === subview}
                  onClick={() => setSubview(t)}
                >
                  {t}
                </Button>
              ))}
            </div>
            <div className={"runlist " + (reviews ? "reviewlist" : "")}>
              {match.map((x) => (
                <article key={x.id}>
                  {runLink(x, true)}
                  {reviews ? (
                    <Button onClick={() => show(x.id)}>Inspect proof</Button>
                  ) : (
                    <small>{lookup("Projects", x.project)?.name || x.names.project}</small>
                  )}
                  {!reviews && x.stage === 0 && !x.go && <Button onClick={() => move(x.id, "start")}>Start</Button>}
                </article>
              ))}
            </div>
            {!match.length && <p>{pool.length ? "No work matches this filter." : reviews ? "No drafts to review yet." : "No runs yet. Start one from Home."}</p>}
        </>
      </main>
    );
  }
  return (
    <div
      className={
        "shell arc refined" +
        (screen === "quick" ? " scenic" : " inner")
      }
    >
      <div className="window">
        {navigation()}
        <div className="appbody">
          <div className="workspace" hidden={!workspacePages.includes(screen)}>
            {screen === "Projects" && (
              <Button
                className="sectionAction"
                icon={FolderOpen}
                onClick={() => navigate("Folders")}
              >
                Project folders
              </Button>
            )}
            {screen === "Reviews" && (
              <Button
                className="sectionAction"
                icon={CheckCheck}
                onClick={() => navigate("Approvals")}
              >
                Run reviews · {waiting.length}
              </Button>
            )}
            {screen === "Team" && (
              <Button
                className="sectionAction"
                icon={Users}
                onClick={() => navigate("Teams")}
              >
                Manage teams
              </Button>
            )}
            <iframe title="Workspace" ref={frame} sandbox="allow-scripts allow-forms" src="workspace.html" />
          </div>
          {!workspacePages.includes(screen) &&
            (screen === "quick"
              ? homeView()
              : screen === "Folders"
                ? library("Projects")
                : kinds.includes(screen)
                  ? library(screen)
                  : screen === "Settings"
                    ? <Settings snap={snap} update={update} act={act} msg={msg} confirm={confirm} pageHeading={pageHeading} Button={Button} />
                    : runPage())}
        </div>
      </div>
      {dropping && <div className="dropHint">Drop files to add them to Resources</div>}
      <div className="toast" role="status">
        {notice}
      </div>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          closePanel();
        }}
        aria-labelledby="dialog-title"
      >
        <div className="row split">
          <h2 id="dialog-title">{panel}</h2>
          <Button icon={X} aria-label="Close dialog" onClick={closePanel} />
        </div>

        {asking && (
          <>
            <p>{asking.body}</p>
            <div className="row actions">
              <Button onClick={closePanel}>Cancel</Button>
              <Button className="primary" onClick={() => { closePanel(); asking.run(); }}>{asking.action}</Button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
function Root() {
  const [snap, setSnap] = useState(null),
    [live, setLive] = useState({}),
    [update, setUpdate] = useState({ status: "idle" });
  useEffect(() => {
    const off = [
      zoke.on("state", (next) => {
        setSnap(next);
        setLive((old) => Object.fromEntries(Object.entries(old).filter(([id]) => next.runs.find((r) => r.id === id)?.stage === 1)));
      }),
      zoke.on("text", ({ id, delta }) => setLive((old) => ({ ...old, [id]: (old[id] || "") + delta }))),
      zoke.on("update", (next) => setUpdate((old) => ({ ...old, ...next }))),
    ];
    call("snapshot").then(setSnap);
    call("status").then((next) => setUpdate((old) => ({ ...old, ...next })));
    return () => off.forEach((f) => f());
  }, []);
  if (!snap) return null;
  return (
    <MotionConfig reducedMotion={snap.prefs.motion === "Reduced" ? "always" : "user"}>
      <App snap={snap} live={live} update={update} />
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")).render(<Root />);
