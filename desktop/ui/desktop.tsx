import React, { useEffect, useState } from "react";
import { Download, FolderOpen, RotateCcw, Upload } from "lucide-react";
import { Gauges } from "./ui/50438";

export const zoke = (window as any).zoke;
export async function call(method: string, args: object = {}) {
  const r = await zoke.call(method, args);
  if (!r.ok) throw Object.assign(Error(r.error.message), { code: r.error.code });
  return r.value;
}

const providers = [
  { id: "anthropic", name: "Claude", hint: "Anthropic API key" },
  { id: "openai", name: "ChatGPT", hint: "OpenAI API key" },
];

function LocalModels({ snap, act, confirm, Button }) {
  const [url, setUrl] = useState(snap.providers.compatUrl || "http://127.0.0.1:11434");
  const [key, setKey] = useState(""), [busy, setBusy] = useState(false), on = snap.providers.compat;
  async function connect(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await act("connect", { provider: "compat", url: url.trim(), key: key.trim() }, "Local models connected");
    setBusy(false);
    if (ok) setKey("");
  }
  return (
    <div className="provider">
      <h3>Local models</h3>
      {on ? (
        <div className="row">
          <small>Connected · {(snap.providers.compatModels || []).length} models</small>
          <Button onClick={() => confirm("Disconnect local models?", "The saved address and optional key are removed from this PC.", "Disconnect", () => act("disconnect", { provider: "compat" }, "Local models disconnected"))}>Disconnect</Button>
        </div>
      ) : (
        <form className="grid" onSubmit={connect}>
          <input aria-label="Local model address" placeholder="http://127.0.0.1:11434" value={url} onChange={(e) => setUrl(e.target.value)} />
          <input type="password" autoComplete="off" spellCheck={false} aria-label="Optional local model key" placeholder="Optional API key" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="primary" type="submit" disabled={busy || !url.trim()}>{busy ? "Checking…" : "Connect"}</button>
        </form>
      )}
      <p>Works with Ollama, LM Studio, llama.cpp and other OpenAI-compatible servers. The key is optional.</p>
    </div>
  );
}

function Provider({ p, snap, act, confirm, Button }) {
  const [key, setKey] = useState(""), [busy, setBusy] = useState(false), on = snap.providers[p.id];
  async function connect(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await act("connect", { provider: p.id, key: key.trim() }, p.name + " connected");
    setBusy(false);
    if (ok) setKey("");
  }
  return (
    <div className="provider">
      <h3>{p.name}</h3>
      {on ? (
        <div className="row">
          <small>Connected</small>
          {p.id === "openai" && (
            <select aria-label="ChatGPT model" value={snap.providers.openaiModel || ""} onChange={(e) => act("openaiModel", { model: e.target.value })}>
              <option value="" disabled>Choose a model</option>
              {(snap.providers.openaiModels || []).map((m) => <option key={m}>{m}</option>)}
            </select>
          )}
          <Button onClick={() => confirm("Disconnect " + p.name + "?", "The saved key is removed from this PC. New work with " + p.name + " waits until you connect again.", "Disconnect", () => act("disconnect", { provider: p.id }, p.name + " disconnected"))}>Disconnect</Button>
        </div>
      ) : (
        <form className="row" onSubmit={connect}>
          <input type="password" autoComplete="off" spellCheck={false} aria-label={p.hint} placeholder={p.hint} value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="primary" type="submit" disabled={busy || !key.trim()}>{busy ? "Checking…" : "Connect"}</button>
        </form>
      )}
    </div>
  );
}

function ThisPC() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const read = () => call("system").then(setNow, () => {});
    read();
    const timer = setInterval(read, 2500);
    return () => clearInterval(timer);
  }, []);
  return (
    <section>
      <h2>This PC</h2>
      <div className="gauge">
        <Gauges readings={[{ label: "CPU", value: now?.cpu ?? 0 }, { label: "Memory", value: now?.memory ?? 0 }, { label: "Disk", value: now?.disk ?? 0 }]} />
      </div>
    </section>
  );
}

const words = {
  idle: "Updates install when Zoke starts.", checking: "Checking…", current: "You have the latest version.", downloading: "Downloading in the background.", ready: "Ready. It installs the next time Zoke starts.",
  offline: "Can't reach the update server. Zoke will try again.", unsigned: "The update couldn't be verified, so it wasn't installed.", failed: "The update didn't finish. Zoke will try again.", off: "Updates aren't set up in this build.",
};
const localWords = { offline: "The release folder on this PC is missing or empty. Zoke will try again.", downloading: "Getting the update ready." };

export function Settings({ snap, update, act, msg, confirm, pageHeading, Button }) {
  const { prefs } = snap, set = (change) => act("prefs", { change });
  const [name, setName] = useState(prefs.name || ""), [backups, setBackups] = useState(null);
  return (
    <main className="page">
      {pageHeading("Settings")}
      <div className="preferences">
        <section>
          <h2>Home</h2>
          <p>Choose a model and effort for each message in the composer. Each bot remembers its last choice. Auto stays the default.</p>
          <label className="field">
            Your name
            <input value={name} maxLength={40} placeholder="You" onChange={(e) => setName(e.target.value)} onBlur={() => name !== (prefs.name || "") && set({ name })} />
          </label>
        </section>
        <ThisPC />
        <section>
          <h2>Providers</h2>
          {providers.map((p) => <Provider key={p.id} {...{ p, snap, act, confirm, Button }} />)}
          <LocalModels {...{ snap, act, confirm, Button }} />
          <p>Keys are encrypted for your Windows account and stay on this PC. Requests and attached files go to the provider you choose, which bills your account.</p>
        </section>
        <section>
          <h2>Appearance</h2>
          <label className="field">
            Size
            <select value={prefs.scale} onChange={(e) => set({ scale: Number(e.target.value) })}>
              {[[0.9, "Smaller"], [1, "Standard"], [1.1, "Larger"], [1.25, "Largest"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="row"><input type="checkbox" checked={prefs.motion === "Reduced"} onChange={(e) => set({ motion: e.target.checked ? "Reduced" : "System" })} />Reduce motion</label>
          <h2>Notifications</h2>
          <label className="row"><input type="checkbox" checked={prefs.notifications} onChange={(e) => set({ notifications: e.target.checked })} />Tell me when work needs me</label>
        </section>
        <section>
          <h2>Updates</h2>
          <p role="status">Version {update.version}{update.next && update.next !== update.version ? " · " + update.next + " available" : ""}<br />{update.message || (update.local && localWords[update.status]) || words[update.status] || words.idle}{update.local && <><br />Updates come from the signed release folder on this PC.</>}</p>
          {update.status === "downloading" && <progress max={100} value={update.progress || 0} aria-label="Download progress" />}
          {update.notes && <p className="notes">{update.notes}</p>}
          <div className="row">
            {update.status === "ready" ? <Button className="primary" icon={RotateCcw} onClick={() => act("installUpdate")}>Restart and update</Button>
              : <Button icon={RotateCcw} disabled={["checking", "downloading"].includes(update.status)} onClick={() => act("checkUpdate")}>Check for updates</Button>}
          </div>
        </section>
        <section>
          <h2>Your data</h2>
          <div className="row">
            <Button icon={Upload} onClick={async () => { const f = await act("exportData"); if (f?.saved) msg("Exported"); }}>Export</Button>
            <Button icon={Download} onClick={async () => { if (await act("backup", {}, "Backup saved")) setBackups(await call("backups")); }}>Back up now</Button>
            <Button icon={FolderOpen} onClick={() => act("openData")}>Open data folder</Button>
          </div>
          <Button aria-expanded={!!backups} onClick={async () => setBackups(backups ? null : await call("backups"))}>Restore a backup</Button>
          {backups && (backups.length ? backups.map((b) => (
            <Button key={b.name} onClick={() => confirm("Restore this backup?", "Zoke restarts with your data from " + new Date(b.at).toLocaleString() + ". Your current data is backed up first.", "Restore", () => act("restore", { name: b.name }))}>
              {new Date(b.at).toLocaleString()}
            </Button>
          )) : <p>No backups yet.</p>)}
          <p>Everything is saved on this PC. Provider keys are never exported.</p>
        </section>
      </div>
    </main>
  );
}
