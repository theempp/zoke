import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { NotchItem, NotchLeftWing, NotchRightWing } from "./ui/25735";
import {
  MessageSquare,
  FolderKanban,
  Settings2,
  Search,
  PanelLeft,
  Minus,
  Monitor,
  Maximize2,
  Play,
  Pause,
  CheckCheck,
  Pencil,
  Bot,
  FolderOpen,
  Boxes,
  PanelRight,
  SlidersHorizontal,
  ListFilter,
  ArrowLeft,
  SquareArrowOutUpRight,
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
import Notch from "./ui/45931";
import {
  House,
  CalendarDays,
  LayoutGrid,
  FolderClosed,
  Command,
  Send,
  UsersRound,
  Ellipsis,
  Lightbulb,
  Layers3,
} from "lucide-react";
import Flywheel from "./ui/55842";
import Plan from "./ui/2127";
import Calls from "./ui/20123";
import { AgentTrace } from "./ui/26968";
import GaugeDemo from "./ui/50438";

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
const models = ["Auto", "Claude", "ChatGPT", "Sonnet", "Opus"];
const accents = ["#818cf8", "#fb9670", "#4acdae", "#ef82a5", "#7cb7ff"];
const starters = [
  "Compare the Wild North covers",
  "Check the mobile title crop",
  "Prepare a private review",
];
const phases = ["Queued", "Running", "Review", "Approved"];
const initial = {
  Agents: [
    {
      id: "pip",
      name: "Pip",
      detail: "Project lead",
      portrait: 0,
      Skills: ["brief"],
      Resources: ["notes"],
    },
    {
      id: "luna",
      name: "Luna",
      detail: "Cover designer",
      portrait: 1,
      Skills: ["crop"],
      Resources: ["ridge", "valley"],
    },
    {
      id: "kit",
      name: "Kit",
      detail: "Copywriter",
      portrait: 2,
      Skills: ["brief"],
      Resources: ["notes"],
    },
    {
      id: "moss",
      name: "Moss",
      detail: "Researcher",
      portrait: 3,
      Skills: ["research"],
      Resources: ["notes"],
    },
  ],
  Teams: [
    {
      id: "field",
      name: "Field team",
      detail: "Cover production",
      Agents: ["pip", "luna"],
      Skills: ["crop"],
      Resources: ["notes"],
    },
    {
      id: "editors",
      name: "Editorial",
      detail: "Research and copy",
      Agents: ["kit", "moss"],
      Skills: ["research"],
      Resources: ["notes"],
    },
  ],
  Skills: [
    {
      id: "research",
      name: "Collect sources",
      detail: "Organize the project references by topic.",
    },
    {
      id: "brief",
      name: "Write a brief",
      detail: "Summarize the request and list the deliverables.",
    },
    {
      id: "crop",
      name: "Check a cover crop",
      detail: "Compare title clearance at a narrow width.",
    },
  ],
  Resources: [
    { id: "ridge", name: "Ridge.jpg", detail: "Wild North cover", art: 0 },
    { id: "valley", name: "Valley.jpg", detail: "Alternate cover", art: 1 },
    {
      id: "notes",
      name: "Travel brief",
      detail: "Keep the summit visible and allow room for the title.",
    },
  ],
  Projects: [
    {
      id: "season",
      name: "Off Season",
      detail: "Refine the campaign headline.",
      Teams: ["editors"],
      Resources: ["notes"],
    },
    {
      id: "wild",
      name: "Wild North",
      detail: "Select the cover and verify the mobile crop.",
      Teams: ["field"],
      Resources: ["ridge", "valley"],
    },
    {
      id: "night",
      name: "Night Shift",
      detail: "Prepare the final credits.",
      Teams: ["field"],
      Resources: [],
    },
  ],
};
const seed = [
  {
    id: "sample",
    title: "Compare the cover crops",
    project: "wild",
    recipient: "luna",
    stage: 2,
    art: 0,
    prompt: "Compare Ridge and Valley",
    files: ["ridge", "valley"],
    tool: "Think",
    model: "Auto",
    retried: true,
  },
  {
    id: "credits",
    title: "Check the closing credits",
    project: "night",
    recipient: "pip",
    stage: 0,
    art: 9,
    prompt: "Check the closing credits",
    files: [],
    tool: "Build",
    model: "Auto",
  },
  {
    id: "briefing",
    title: "Read the travel brief",
    project: "wild",
    recipient: "pip",
    stage: 1,
    art: 4,
    prompt: "Read the travel brief",
    files: ["notes"],
    tool: "Think",
    model: "Auto",
  },
];
const choice = "Refined";

const veil = false,
  drift = false;
const schedule = "Anchor";
const workspaceHtml = new TextDecoder()
  .decode(Uint8Array.from(atob(VISTA_FIRST), (c) => c.charCodeAt(0)))
  .replace("VISTA_SCHEDULE", schedule);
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
    style={{ backgroundImage: "var(--p" + n + ")" }}
  />
);
function Button({ icon: Icon, children, ...props }) {
  return (
    <button type="button" {...props}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}
function App() {
  const [data, setData] = useState(initial),
    [runs, setRuns] = useState(seed),
    [project, setProject] = useState("wild"),
    [recipient, setRecipient] = useState("luna");
  const [screen, setScreen] = useState("quick"),
    [focus, setFocus] = useState("sample"),
    [tab, setTab] = useState("Plan"),
    [event, setEvent] = useState(0),
    [compare, setCompare] = useState(false);
  const [drafts, setDrafts] = useState({}),
    [attach, setAttach] = useState({}),
    [tools, setTools] = useState({}),
    [popup, setPopup] = useState(""),
    [query, setQuery] = useState(""),
    [option, setOption] = useState(0);
  const [model, setModel] = useState("Auto"),
    [effort, setEffort] = useState("Medium"),
    [candidate, setCandidate] = useState("Auto"),
    [power, setPower] = useState("Medium");
  const [panel, setPanel] = useState(""),
    [edit, setEdit] = useState(null),
    [entry, setEntry] = useState(null),
    [notice, setNotice] = useState(""),
    [filtered, filter] = useState(false);
  const dialog = useRef(null),
    origin = useRef(null),
    input = useRef(null),
    uid = useRef(0);
  const [mode, setMode] = useState("app");
  const [expanded, setExpanded] = useState(false),
    [widgetTab, setWidgetTab] = useState("Activity"),
    [widgetFocus, setWidgetFocus] = useState("briefing");
  const [floating, setFloating] = useState(null),
    [widgetEnabled, setWidgetEnabled] = useState(true);
  const [search, setSearch] = useState(""),
    [browse, setBrowse] = useState(""),
    [zoomed, setZoomed] = useState(false);
  const [menu, setMenu] = useState(false),
    [subview, setSubview] = useState("All"),
    [pageBefore, setPageBefore] = useState("Runs");
  const workspaceData = useRef(data);
  workspaceData.current = data;
  const [homeJobs, setHomeJobs] = useState([]);
  const frame = useRef(null);
  const menuBox = useRef(null);
  function post(message) {
    frame.current?.contentWindow?.postMessage(message, "*");
  }
  function syncRoster() {
    post({
      kind: "roster",
      members: data.Agents.map(({ name, detail, portrait }) => ({
        name,
        detail,
        portrait,
      })),
    });
  }
  useEffect(syncRoster, [data.Agents]);
  function syncTasks() {
    post({
      kind: "quickTasks",
      tasks: runs
        .filter((r) => r.custom)
        .map((r) => ({
          id: r.id,
          title: r.title,
          project: r.project,
          status: r.paused ? "Paused" : phases[r.stage],
        })),
    });
  }
  useEffect(syncTasks, [runs]);
  const proofApproved = runs.find((x) => x.id === "sample")?.stage === 3;
  useEffect(() => {
    post({ kind: "approval", approved: proofApproved });
  }, [proofApproved]);
  useEffect(() => {
    function receive(e) {
      if (e.source !== frame.current?.contentWindow) return;
      const message = e.data;
      if (
        message?.kind === "section" &&
        workspacePages.includes(message.name)
      ) {
        setHomeJobs(message.jobs);
        setScreen((current) =>
          workspacePages.includes(current) ? message.name : current,
        );
        setRuns((old) => {
          const target = message.approved ? 3 : 2;
          return old.find((x) => x.id === "sample")?.stage === target
            ? old
            : old.map((x) => (x.id === "sample" ? { ...x, stage: target } : x));
        });
      }
      if (message?.kind === "compose") {
        const folder = ["wild", "season", "night"][message.j];
        const person = workspaceData.current.Agents[message.w];
        if (!folder || !person) return;
        const destination = folder + "/" + person.id;
        setDrafts((old) => ({
          ...old,
          [destination]: old[destination] || message.prompt,
        }));
        if (message.attach) {
          const ids =
            workspaceData.current.Projects.find((p) => p.id === folder)
              ?.Resources || [];
          setAttach((old) => ({
            ...old,
            [destination]: Array.from(
              new Set([...(old[destination] || []), ...ids]),
            ),
          }));
        }
        thread(person.id, folder);
      }
      if (message?.kind === "openRun") {
        setFocus(message.id);
        setPageBefore("Projects");
        setCompare(false);
        setTab("Plan");
        setEvent(0);
        setScreen("work");
      }
      if (message?.kind === "member") {
        setData((old) => {
          const members = old.Agents.slice();
          const prior = members[message.index] || {
            id: "member" + message.index,
            Skills: [],
            Resources: [],
          };
          members[message.index] = {
            ...prior,
            name: message.name,
            detail: message.role,
            portrait: message.portrait,
          };
          return { ...old, Agents: members };
        });
      }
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

  const tileRefs = useRef([]),
    buttonRef = useRef(null);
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
    setExpanded(false);
    setMenu(false);
    setSubview("All");
    filter(false);
    window.scrollTo(0, 0);
  }
  function pause(x) {
    if (x.fromHome) {
      post({ kind: "pausePlan", j: x.j });
      return;
    }
    setRuns((old) =>
      old.map((r) => (r.id === x.id ? { ...r, paused: !r.paused } : r)),
    );
  }
  function backToTiles() {
    setZoomed(false);
    requestAnimationFrame(() => tileRefs.current[entry?.portrait]?.focus());
  }
  function windowMode(next) {
    setMode(next);
    setExpanded(false);
    setMenu(false);
    window.scrollTo(0, 0);
    if (next === "quit") {
      post({ kind: "pauseAll" });
      floating?.close();
      setFloating(null);
      setRuns((old) =>
        old.map((r) => (r.stage === 1 ? { ...r, paused: true } : r)),
      );
    }
  }
  async function popout() {
    if (floating) {
      floating.close();
      return;
    }
    try {
      const win = await window.documentPictureInPicture.requestWindow({
        width: 450,
        height: 405,
      });
      for (const sheet of document.querySelectorAll("style"))
        win.document.head.appendChild(sheet.cloneNode(true));
      win.document.body.className = "detached";
      win.addEventListener(
        "pagehide",
        () => {
          setFloating(null);
          setExpanded(false);
        },
        { once: true },
      );
      setExpanded(false);
      setFloating(win);
    } catch {
      msg("Pop-out unavailable here. Use Minimize for the desktop preview.");
    }
  }
  useEffect(() => {
    document.title =
      "Zoke · " +
      choice +
      " / " +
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
          ref={(b) => (tileRefs.current[i] = b)}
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

  const allPeople = [...data.Agents, ...data.Teams];
  const who = allPeople.find((x) => x.id === recipient);
  const lookup = (kind, id) => data[kind].find((x) => x.id === id);
  const key = project + "/" + recipient,
    draft = drafts[key] || "",
    files = attach[key] || [],
    tool = tools[key] || "Think";
  const selected = runs.find((x) => x.id === focus) || runs[0];
  const current = runs.filter(
    (x) => x.project === project && x.recipient === recipient && x.custom,
  );
  const visible = runs.filter((x) => !filtered || x.project === project);
  const status = selected.paused ? "Paused" : phases[selected.stage];
  const msg = (s) => setNotice(s);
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
  function send(text = draft) {
    if (!text.trim()) return;
    setWidgetTab("Activity");
    const id = "run" + ++uid.current;
    const team = lookup("Teams", recipient);
    const agents = team
      ? team.Agents.map((agent) => lookup("Agents", agent)).filter(Boolean)
      : [who];
    const skills = [
      ...new Set([
        ...agents.flatMap((agent) => agent.Skills || []),
        ...(team?.Skills || []),
      ]),
    ];
    const resources = [
      ...new Set([
        ...files,
        ...agents.flatMap((agent) => agent.Resources || []),
        ...(team?.Resources || []),
        ...(lookup("Projects", project)?.Resources || []),
      ]),
    ];
    const created = {
      id,
      title: text.trim().slice(0, 90),
      prompt: text.trim(),
      recipient,
      project,
      stage: 1,
      art: lookup("Resources", resources[0])?.art ?? 0,
      files: resources,
      skills,
      workers: agents.map((x) => x.name),
      tool,
      model,
      effort,
      custom: true,
    };
    setRuns((old) => [created, ...old]);
    setFocus(id);
    setFeedFilter("All");
    setCompare(false);
    setTab("Plan");
    setDrafts((old) => ({ ...old, [key]: "" }));
    setAttach((old) => ({ ...old, [key]: [] }));
    setPopup("");
    setWidgetFocus(id);
    msg("Simulation started");
  }
  function show(id) {
    setFocus(id);
    setCompare(false);
    setEvent(0);
    setTab("Plan");
    navigate("work");
  }
  function move(id, stage) {
    setRuns((old) => old.map((x) => (x.id === id ? { ...x, stage } : x)));
    msg(phases[stage]);
  }
  function review(x) {
    setRuns((old) =>
      old.map((r) => (r.id === x.id ? { ...r, stage: 2, retried: true } : r)),
    );
    msg(
      x.retried
        ? "Ready for review"
        : "Sample retry passed. Original result retained.",
    );
  }
  function openPanel(name) {
    if (!panel) origin.current = document.activeElement;
    setPanel(name);
    setEntry(null);
    setEdit(null);
    if (name === "Flywheel") {
      setCandidate(model);
      setPower(effort);
    }
  }
  function closePanel() {
    setPanel("");
    setEdit(null);
    setEntry(null);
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
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    function shortcut(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (panel || mode !== "app") return;
        navigate("quick");
        requestAnimationFrame(() => input.current?.focus());
      }
      if (e.key === "Escape" && !panel) {
        if (menu) setMenu(false);
        else if (popup) setPopup("");
        else if (expanded) setExpanded(false);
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
    mode,
    expanded,
    zoomed,
    edit,
    entry?.portrait,
    menu,
  ]);
  function startEdit(kind, item) {
    const extras = {
      Agents: { portrait: 0, Skills: [], Resources: [] },
      Teams: { Agents: [], Skills: [], Resources: [] },
      Projects: { Teams: [], Resources: [] },
    };
    setEntry(item ? { ...item } : { name: "", detail: "", ...extras[kind] });
    setZoomed(false);
    setEdit(kind);
  }
  function save(e) {
    e.preventDefault();
    if (!entry.name.trim() || (edit === "Teams" && !entry.Agents.length))
      return;
    if (
      edit === "Agents" &&
      ((!entry.id && data.Agents.length >= 8) ||
        data.Agents.some(
          (a) =>
            a.id !== entry.id &&
            a.name.toLowerCase() === entry.name.trim().toLowerCase(),
        ))
    ) {
      msg("Use a unique name. Up to eight agents are available.");
      return;
    }
    const item = {
      ...entry,
      name: entry.name.trim(),
      id: entry.id || "item" + ++uid.current,
    };
    setData((old) => ({
      ...old,
      [edit]: entry.id
        ? old[edit].map((x) => (x.id === item.id ? item : x))
        : [...old[edit], item],
    }));
    setBrowse(item.id);
    setSearch("");
    msg(item.name + " saved");
    setEntry(null);
    setEdit(null);
  }
  function editor() {
    return (
      <form className="editor" onSubmit={save}>
        <label>
          Name
          <input
            autoFocus
            required
            value={entry.name}
            onChange={(e) => setEntry({ ...entry, name: e.target.value })}
          />
        </label>
        <label>
          {edit === "Agents" ? "Role" : "Description"}
          <textarea
            value={entry.detail}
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
                {k === "Agents" ? " · Choose at least one" : ""}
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
  const events = [
    [
      "Read project context",
      "Files",
      selected.files
        .map((id) => lookup("Resources", id)?.name)
        .filter(Boolean)
        .join(", ") || "Project brief",
      "Context ready",
    ],
    [
      "Check the draft",
      "Preview",
      selected.prompt,
      selected.project === "wild"
        ? "Sample check flagged title clearance"
        : "Sample check flagged an incomplete deliverable",
    ],
    [
      "Prepare review evidence",
      "Files",
      "Apply the sample correction",
      "Evidence staged for private review",
    ],
  ].slice(
    0,
    selected.stage === 0
      ? 0
      : selected.stage === 2 || selected.stage === 3 || selected.retried
        ? 3
        : 2,
  );
  const planTasks = [
    ["Read project context", "Gather the assigned skills and files."],
    ["Check the draft", "Inspect the selected deliverable."],
    ["Prepare review evidence", "Save a private preview for approval."],
  ].map(([title, description], i) => ({
    id: String(i),
    title,
    description,
    status:
      selected.stage === 0
        ? "pending"
        : i === 0
          ? "completed"
          : i === 1
            ? "need-help"
            : "pending",
    priority: i === 1 ? "high" : "medium",
    level: 0,
    dependencies: [],
    subtasks: [],
  }));
  const callList = events.map(([name, category, command, output], i) => ({
    tool_call_id: String(i),
    tool_name: name,
    tool_category: category,
    integration_name: category,
    message: name,
    inputs: { command },
    output,
  }));
  const spans = events.map(([label, , , detail], i) => ({
    id: String(i),
    label,
    start: i * 1600,
    end: 1300 + i * 1600,
    detail,
    status: i === 1 ? "error" : "ok",
    kind: "tool",
  }));
  function stageActions(x) {
    return (
      <div className="row actions">
        {x.stage === 0 && (
          <Button className="primary" onClick={() => move(x.id, 1)}>
            Start simulation
          </Button>
        )}
        {x.stage === 1 && (
          <Button onClick={() => pause(x)}>
            {x.paused ? "Resume" : "Pause"}
          </Button>
        )}
        {x.stage === 1 && !x.paused && (
          <Button className="primary" onClick={() => review(x)}>
            Run sample check
          </Button>
        )}
        {x.stage >= 2 && (
          <Button
            className="primary"
            icon={Check}
            onClick={() => move(x.id, x.stage === 2 ? 3 : 2)}
          >
            {x.stage === 2 ? "Approve draft" : "Undo approval"}
          </Button>
        )}
        <Button
          icon={Paperclip}
          onClick={() => {
            setProject(x.project);
            choose(x.recipient);
            setAttach((old) => ({
              ...old,
              [x.project + "/" + x.recipient]: x.files,
            }));
            navigate("quick");
            requestAnimationFrame(() => input.current?.focus());
          }}
        >
          Discuss draft
        </Button>
      </div>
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
                  allPeople.find((x) => x.id === selected.recipient)?.name}
              </p>
              <p>
                <b>Settings</b> {selected.model} · {selected.effort || "Medium"}{" "}
                · {selected.tool}
              </p>
              {!!selected.skills?.length && (
                <p>
                  <b>Skills</b>{" "}
                  {selected.skills
                    .map((id) => lookup("Skills", id)?.name)
                    .join(", ")}
                </p>
              )}
              {!!selected.files.length && (
                <p>
                  <b>Resources</b>{" "}
                  {selected.files
                    .map((id) => lookup("Resources", id)?.name)
                    .join(", ")}
                </p>
              )}
            </div>
            <Plan
              key={selected.id + status}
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
            <p>No calls recorded. Start the simulation to see tool activity.</p>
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
                  defaultTime={0}
                  duration={5000}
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
    const hasPair =
      selected.project === "wild" && selected.files.includes("ridge");
    return (
      <section className="evidence">
        <div className="row split">
          <span className="status">{status}</span>
          {hasPair && (
            <Button
              icon={Scan}
              onClick={() => setCompare(!compare)}
              aria-pressed={compare}
            >
              Compare crops
            </Button>
          )}
        </div>
        <h2>{selected.title}</h2>
        <div className={"proof " + (compare && hasPair ? "pair" : "")}>
          <figure>
            {art(selected.art, hasPair ? "Ridge cover" : "Project preview")}
            <figcaption>
              {hasPair ? "Ridge · Draft A" : "Sample preview"}
            </figcaption>
          </figure>
          {compare && hasPair && (
            <figure>
              {art(1, "Valley cover")}
              <figcaption>Valley · Draft B</figcaption>
            </figure>
          )}
        </div>
        {selected.stage >= 2 && (
          <p>
            {hasPair
              ? "Ridge leaves room above the summit. Valley gives the foreground more space. The sample mobile check passed after the title moved up."
              : "The sample check is complete. Inspect the plan and calls before approving."}
          </p>
        )}
        {stageActions(selected)}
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
            title={person.detail}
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
                  {owner(x).name} · {lookup("Projects", x.project).name}
                </small>
              </span>
              <span className="state">{stateOf(x)}</span>
              <ChevronRight size={16} />
            </Button>
          ))}
          {!list.length && <p>No matching work.</p>}
        </div>
      </section>
    );
  }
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
                        <small>{owner(review).name} · Ready for review</small>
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
            {veil && (
              <aside className="quickpeople">
                {allPeople.map((person) => (
                  <Button
                    key={person.id}
                    aria-pressed={person.id === recipient}
                    onClick={() => choose(person.id)}
                  >
                    {avatar(person, 26)}
                    {person.name}
                  </Button>
                ))}
              </aside>
            )}
            <div className="writing">
              <div className="row split conversation">
                <div className="row">
                  {avatar(who, drift ? 39 : 48)}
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
                <div className="messages">
                  {[...current].reverse().map((r) => (
                    <div key={r.id}>
                      <p className="message">{r.prompt}</p>
                      <Button
                        className="runlink"
                        icon={Activity}
                        onClick={() => show(r.id)}
                      >
                        {r.paused ? "Paused" : phases[r.stage]} · Inspect
                        simulation <ArrowUpRight size={14} />
                      </Button>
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
                  <Button
                    className="modelPick"
                    title="Choose a model"
                    icon={Orbit}
                    onClick={() => openPanel("Flywheel")}
                  >
                    {model}
                    <ChevronDown size={14} />
                  </Button>
                  <button
                    className="primary send"
                    type="submit"
                    aria-label="Send sample prompt"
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
                        : "Choose a sample tool"}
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
                    {!matches.length && <small>No matches</small>}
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
  const active = runs.filter((x) => x.stage === 1);
  const waiting = runs.filter((x) => x.stage === 2);
  const owner = (x) => allPeople.find((a) => a.id === x.recipient);
  const stateOf = (x) => (x.paused ? "Paused" : phases[x.stage]);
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
    const picture =
      project === "wild"
        ? 0
        : project === "night"
          ? 9
          : project === "season"
            ? 4
            : 12;
    return (
      <label
        className="rootBanner"
        style={{ "--picture": "var(--p" + picture + ")" }}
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
            <Button
              icon={Minus}
              aria-label="Minimize"
              title="Minimize"
              onClick={() => windowMode("desktop")}
            />
            <Button
              icon={X}
              aria-label="Quit preview"
              title="Quit preview"
              onClick={() => windowMode("quit")}
            />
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
            {owner(x)?.name} · {stateOf(x)}
          </small>
          <strong>{x.title}</strong>
        </span>
        <ChevronRight size={16} />
      </Button>
    );
  }

  function pageHeading(title, actions) {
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
    if (x.art != null || kind === "Projects")
      return art(
        x.art ?? (x.id === "night" ? 9 : x.id === "wild" ? 0 : 12),
        x.name,
      );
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
            <p>{x.detail}</p>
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
      <Button className="primary" icon={Plus} onClick={() => startEdit(kind)}>
        New {singular(kind)}
      </Button>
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
    const countLabel = (n, unit) => n + " " + unit + (n === 1 ? "" : "s");
    const usesCount = (x) =>
      allPeople.filter((person) => person[kind]?.includes(x.id)).length;
    const tiles = entries.map((x) => (
      <Button
        className="directory"
        key={x.id}
        aria-pressed={item?.id === x.id && (!veil || !!browse)}
        onClick={() => setBrowse(x.id)}
      >
        {preview(kind, x, veil ? 84 : 40)}
        <span>
          <strong>{x.name}</strong>
          <small>{x.detail}</small>
        </span>
        <ChevronRight size={16} />
      </Button>
    ));
    if (drift)
      return (
        <main className="page ledger">
          {pageHeading(
            kind,
            <>
              {searchBox}
              {create}
            </>,
          )}
          <div className="ledgerbody">
            {entries.map((x) => (
              <section key={x.id}>
                <Button
                  className="fold"
                  aria-expanded={browse === x.id}
                  onClick={() => setBrowse(browse === x.id ? "" : x.id)}
                >
                  {preview(kind, x, 41)}
                  <strong>{x.name}</strong>
                  <span>{x.detail}</span>
                  <small>
                    {kind === "Agents"
                      ? countLabel(x.Skills.length, "skill")
                      : kind === "Teams"
                        ? countLabel(x.Agents.length, "member")
                        : kind === "Projects"
                          ? countLabel(
                              runs.filter((r) => r.project === x.id).length,
                              "run",
                            )
                          : countLabel(usesCount(x), "assignment")}
                  </small>
                  {browse === x.id ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </Button>
                {browse === x.id && detail(kind, x)}
              </section>
            ))}
            {!entries.length && <p>No matches. Try a different name.</p>}
          </div>
        </main>
      );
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
            No matches. Change your search or create a new {singular(kind)}.
          </p>
        ) : veil && browse ? (
          <>
            <Button icon={ArrowLeft} onClick={() => setBrowse("")}>
              All {kind.toLowerCase()}
            </Button>
            {detail(kind, item)}
          </>
        ) : (
          <div className="directoryLayout">
            <div
              className="directoryList"
              onKeyDown={(e) => {
                if (veil || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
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
            {!veil && detail(kind, item)}
          </div>
        )}
      </main>
    );
  }
  function runPage() {
    if (screen === "work")
      return (
        <main className="page">
          <Button icon={ArrowLeft} onClick={() => navigate(pageBefore)}>
            Back to {label(pageBefore)}
          </Button>
          {pageHeading(
            "Run details",
            <Button icon={Monitor} onClick={() => windowMode("desktop")}>
              View desktop
            </Button>,
          )}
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
    if (drift)
      return (
        <main className="page driftRuns">
          {pageHeading(
            label(screen),
            <>
              <Button
                icon={Plus}
                className="primary"
                onClick={() => navigate("quick")}
              >
                New run
              </Button>
            </>,
          )}
          <div className="grouped">
            {data.Projects.map((p) => {
              const list = pool.filter((x) => x.project === p.id);
              if (!list.length) return null;
              return (
                <section key={p.id}>
                  <h2>{p.name}</h2>
                  {list.map((x) => (
                    <div key={x.id} className="checkline">
                      <small>{stateOf(x)}</small>
                      {runLink(x, reviews)}
                      {x.stage === 0 && (
                        <Button onClick={() => move(x.id, 1)}>Start</Button>
                      )}
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
          {!pool.length && <p>All caught up.</p>}
        </main>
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
        {veil && !reviews ? (
          <>
            <div className="lanes">
              {phases.map((phase, i) => (
                <section
                  className="lane"
                  key={phase}
                  onDragOver={(e) => {
                    if (i === 1) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    if (
                      i === 1 &&
                      runs.some((x) => x.id === id && x.stage === 0)
                    )
                      move(id, 1);
                  }}
                >
                  <h2>
                    {phase}{" "}
                    <small>{visible.filter((x) => x.stage === i).length}</small>
                  </h2>
                  {visible
                    .filter((x) => x.stage === i)
                    .map((x) => (
                      <article
                        key={x.id}
                        draggable={x.stage === 0}
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", x.id)
                        }
                        className={x.id === selected.id ? "picked" : ""}
                      >
                        <Button
                          className="card"
                          aria-pressed={x.id === selected.id}
                          onClick={() => show(x.id)}
                        >
                          {art(x.art)}
                          <small>{lookup("Projects", x.project)?.name}</small>
                          <strong>{x.title}</strong>
                        </Button>
                        <div className="row split cardfoot">
                          {portrait(
                            lookup("Agents", x.recipient)?.portrait,
                            25,
                          )}
                          {i === 0 && (
                            <Button onClick={() => move(x.id, 1)}>Start</Button>
                          )}
                          {i === 1 &&
                            (x.paused ? (
                              <Button onClick={() => pause(x)}>Resume</Button>
                            ) : (
                              <Button onClick={() => review(x)}>
                                Run check
                              </Button>
                            ))}
                          {i === 2 && (
                            <Button onClick={() => show(x.id)}>
                              Review <ChevronRight size={14} />
                            </Button>
                          )}
                          {i === 3 && <small>Approved locally</small>}
                        </div>
                      </article>
                    ))}
                </section>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="row switcher">
              {[
                "All",
                ...(reviews ? phases.slice(2) : [...phases, "Paused"]),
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
                  {runLink(x, reviews || !veil)}
                  {reviews ? (
                    <Button onClick={() => show(x.id)}>Inspect proof</Button>
                  ) : (
                    <small>{lookup("Projects", x.project)?.name}</small>
                  )}
                  {!reviews && x.stage === 0 && (
                    <Button onClick={() => move(x.id, 1)}>Start</Button>
                  )}
                </article>
              ))}
            </div>
            {!match.length && <p>No work matches this filter.</p>}
          </>
        )}
      </main>
    );
  }
  function settings() {
    return (
      <main className="page">
        {pageHeading("Settings")}
        <div className="preferences">
          <section>
            <h2>Home</h2>
            <Button icon={Orbit} onClick={() => openPanel("Flywheel")}>
              {model} · {effort}
            </Button>
            <h2>Desktop notch</h2>
            <label className="row">
              <input
                type="checkbox"
                checked={widgetEnabled}
                onChange={(e) => {
                  setWidgetEnabled(e.target.checked);
                  if (!e.target.checked) floating?.close();
                }}
              />
              Show while Zoke is running
            </label>
            <p>
              Hover to expand. Move away to collapse. Use Enter and Escape with
              a keyboard.
            </p>
            <div className="row">
              <Button icon={Monitor} onClick={() => windowMode("desktop")}>
                Preview desktop
              </Button>
              {window.documentPictureInPicture && (
                <Button
                  disabled={!widgetEnabled}
                  icon={SquareArrowOutUpRight}
                  onClick={popout}
                >
                  {floating ? "Close pop-out" : "Pop out notch"}
                </Button>
              )}
            </div>
            <p>The preview keeps changes in this tab until reload.</p>
          </section>
          <section>
            <h2>This PC</h2>
            <p>Sample readings</p>
            <div className="gauge">
              <GaugeDemo />
            </div>
          </section>
        </div>
      </main>
    );
  }

  function widget() {
    const linked = homeJobs.map((job) => ({
      ...job,
      id: "home-" + job.j,
      recipient: data.Agents[job.w]?.id || "pip",
      project: ["wild", "season", "night"][job.j],
      stage: job.step >= 4 ? 2 : 1,
      fromHome: true,
    }));
    const tasks = [...linked, ...active, ...waiting];
    const running = tasks.filter((x) => x.stage === 1 && !x.paused);
    const featured =
      running.find((r) => r.fromHome) ||
      running.find((r) => r.id === widgetFocus) ||
      running[0] ||
      tasks[0];
    const watched = tasks.find((x) => x.id === widgetFocus) || featured;
    const text = featured
      ? owner(featured).name + " · " + stateOf(featured)
      : "Zoke · Ready";
    const message = featured?.title || "No active runs";
    const compact = {
      type: running.length ? "planning" : "success",
      top: text.slice(0, 32),
      color: running.length ? "#8beac6" : "#b8cafa",
      bottom: message.length > 28 ? message.slice(0, 26) + "…" : message,
    };
    const openInApp = (fn) => {
      if (floating) {
        window.focus();
        floating.close();
      }
      windowMode("app");
      fn();
    };
    return (
      <section
        className={"widget " + (expanded ? "expanded" : "")}
        aria-label="Desktop notch"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setExpanded(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setExpanded(false);
        }}
        onBlur={(e) => {
          if (
            !e.currentTarget.contains(e.relatedTarget) &&
            !e.currentTarget.matches(":hover")
          )
            setExpanded(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            setExpanded(false);
            buttonRef.current?.focus();
          }
        }}
      >
        <NotchLeftWing />
        <NotchRightWing />
        <button
          type="button"
          title={
            expanded ? "Collapse activity" : "Hover to expand agent activity"
          }
          className="compact"
          ref={buttonRef}
          aria-expanded={expanded}
          aria-label={"Agent activity · " + text + " · " + message}
          onClick={() => setExpanded(!expanded)}
        >
          <Notch controlled state={compact} />
        </button>
        {floating && !expanded && (
          <div className="floatIdle">
            <div className="row">
              {avatar(owner(featured || selected), 45)}
              <span>
                {featured?.title || "No active work"}
                <small>
                  {running.length} running · {waiting.length} to review
                </small>
              </span>
            </div>
            <p>Hover here for activity, chat and reviews.</p>
          </div>
        )}
        {expanded && (
          <div className="extension">
            <div className="row split">
              <div className="row" role="tablist" aria-label="Notch views">
                {["Activity", "Chat", "Reviews"].map((t, i) => (
                  <NotchItem
                    id={t}
                    key={t}
                    label={t}
                    icon={[Activity, MessageSquare, CheckCheck][i]}
                    isActive={widgetTab === t}
                    onSelect={setWidgetTab}
                  />
                ))}
              </div>
              <Button
                icon={Maximize2}
                title="Restore app"
                aria-label="Restore app"
                onClick={() => openInApp(() => {})}
              />
            </div>
            {widgetTab === "Chat" ? (
              <div className="miniEditor">
                <aside>
                  {allPeople.map((p) => (
                    <Button
                      key={p.id}
                      aria-pressed={recipient === p.id}
                      onClick={() => choose(p.id)}
                    >
                      {avatar(p, 25)}
                      {p.name}
                    </Button>
                  ))}
                </aside>
                <div>
                  <strong>
                    {who.name} · {selectedProject.name}
                  </strong>
                  <textarea
                    aria-label="Notch draft"
                    value={draft}
                    placeholder="Write a task…"
                    onChange={(e) =>
                      setDrafts((old) => ({ ...old, [key]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        send();
                      }
                    }}
                  />
                  <Button
                    className="primary"
                    disabled={!draft.trim()}
                    icon={ArrowUp}
                    onClick={() => send()}
                  >
                    Start run
                  </Button>
                </div>
              </div>
            ) : widgetTab === "Reviews" ? (
              <div className="miniQueue">
                {waiting.length ? (
                  waiting.map((x) => (
                    <Button
                      key={x.id}
                      onClick={() => openInApp(() => show(x.id))}
                    >
                      {art(x.art)}
                      <span>
                        {x.title}
                        <small>Review with {owner(x).name}</small>
                      </span>
                      <ChevronRight size={16} />
                    </Button>
                  ))
                ) : (
                  <p>No pending reviews.</p>
                )}
              </div>
            ) : watched ? (
              <div className="miniEditor">
                <aside>
                  {tasks.map((x) => (
                    <Button
                      key={x.id}
                      aria-pressed={watched.id === x.id}
                      onClick={() => setWidgetFocus(x.id)}
                    >
                      {avatar(owner(x), 26)}
                      <span>
                        {owner(x).name}
                        <small>{stateOf(x)}</small>
                      </span>
                    </Button>
                  ))}
                </aside>
                <div>
                  <small>
                    {lookup("Projects", watched.project).name} ·{" "}
                    {stateOf(watched)}
                  </small>
                  <h3>{watched.title}</h3>
                  <p>
                    {watched.paused
                      ? "Paused by you"
                      : watched.stage === 2
                        ? "Proof ready for your decision"
                        : watched.fromHome
                          ? "Working on step " + watched.step + " of 4"
                          : "Checking the draft against project files"}
                  </p>
                  <progress
                    max={watched.fromHome ? 4 : 3}
                    value={
                      watched.fromHome
                        ? watched.step
                        : watched.stage === 2
                          ? 3
                          : 2
                    }
                  />
                  <div className="row">
                    {watched.stage === 1 && (
                      <Button
                        onClick={() => pause(watched)}
                        icon={watched.paused ? Play : Pause}
                      >
                        {watched.paused ? "Resume" : "Pause"}
                      </Button>
                    )}
                    <Button
                      className="primary"
                      onClick={() =>
                        openInApp(() => {
                          if (watched.fromHome) {
                            setScreen("Home");
                            post({ kind: "resumePlan", j: watched.j });
                          } else show(watched.id);
                        })
                      }
                    >
                      Open run
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p>No active work. Open Chat to start a run.</p>
            )}
            <div className="row split widgetfoot">
              <small>
                {running.length} running · {waiting.length} to review
              </small>
              {window.documentPictureInPicture && (
                <Button icon={SquareArrowOutUpRight} onClick={popout}>
                  {floating ? "Dock" : "Pop out"}
                </Button>
              )}
            </div>
          </div>
        )}
      </section>
    );
  }
  const desktop = (
    <div className="desktop">
      <div className="desktopCard">
        <Monitor size={28} />
        <h1>Desktop preview</h1>
        <p>
          {mode === "quit"
            ? "Zoke has quit."
            : floating
              ? "Zoke is running in the pop-out."
              : widgetEnabled
                ? "Zoke is running in the background. Hover over the notch above."
                : "Zoke is running with the notch hidden."}
        </p>
        <div className="row">
          <Button className="primary" onClick={() => windowMode("app")}>
            {mode === "quit" ? "Relaunch Zoke" : "Return to Zoke"}
          </Button>
          {mode !== "quit" && (
            <Button onClick={() => windowMode("quit")}>Quit Zoke</Button>
          )}
        </div>
      </div>
    </div>
  );
  return (
    <div
      className={
        "shell arc " +
        choice.toLowerCase() +
        (screen === "quick" ? " scenic" : " inner")
      }
    >
      <div className="window" hidden={mode !== "app"}>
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
            <iframe
              title="Workspace"
              ref={frame}
              sandbox="allow-scripts allow-forms"
              srcDoc={workspaceHtml}
              onLoad={() => {
                syncRoster();
                syncTasks();
                if (workspacePages.includes(screen))
                  post({ kind: "visit", name: screen });
              }}
            />
          </div>
          {!workspacePages.includes(screen) &&
            (screen === "quick"
              ? homeView()
              : screen === "Folders"
                ? library("Projects")
                : kinds.includes(screen)
                  ? library(screen)
                  : screen === "Settings"
                    ? settings()
                    : runPage())}
        </div>
      </div>
      {mode !== "app" && desktop}
      {mode !== "quit" &&
        widgetEnabled &&
        (floating ? createPortal(widget(), floating.document.body) : widget())}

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

        {panel === "This PC" && (
          <>
            <p>Sample CPU, memory and disk readings</p>
            <div className="gauge">
              <GaugeDemo />
            </div>
          </>
        )}
        {panel === "Flywheel" && (
          <>
            <p>Choose a sample model and effort. Apply to use them in Home.</p>
            <div className="wheel">
              <Flywheel
                items={models.map((value, i) => ({
                  value,
                  label: value,
                  description: power,
                  icon: <Orbit size={22} />,
                  accent: accents[i],
                }))}
                value={candidate}
                autoPlay={false}
                onValueChange={setCandidate}
              />
              <div className="wheel-list">
                {models.map((m) => (
                  <Button
                    key={m}
                    aria-pressed={m === candidate}
                    onClick={() => setCandidate(m)}
                  >
                    {m}
                  </Button>
                ))}
              </div>
            </div>
            <label className="row">
              Effort{" "}
              <select value={power} onChange={(e) => setPower(e.target.value)}>
                {["Low", "Medium", "High"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Button
              className="primary"
              onClick={() => {
                setModel(candidate);
                setEffort(power);
                closePanel();
                msg(candidate + " · " + power);
              }}
            >
              Apply model
            </Button>
          </>
        )}
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
