const { contextBridge, ipcRenderer, webUtils } = require("electron");
const EVENTS = ["state", "text", "typing", "update", "open", "notice", "flush", "boot"];
contextBridge.exposeInMainWorld("zoke", {
  call: (method, args) => ipcRenderer.invoke("call", String(method), args),
  window: (action) => ipcRenderer.send("window", String(action)),
  flushed: () => ipcRenderer.send("flushed"),
  // The page never sees a path. Only real dropped files have one.
  dropFiles: (files) => ipcRenderer.invoke("drop", files.map((f) => webUtils.getPathForFile(f)).filter(Boolean)),
  on: (name, fn) => {
    if (!EVENTS.includes(name)) return () => {};
    const listen = (_e, value) => fn(value);
    ipcRenderer.on(name, listen);
    return () => ipcRenderer.removeListener(name, listen);
  },
});
