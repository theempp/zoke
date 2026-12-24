const el = (id) => document.getElementById(id);
window.zoke.on("boot", ({ text, progress, skip }) => {
  el("status").textContent = text;
  el("bar").hidden = progress == null;
  if (progress != null) el("bar").value = progress;
  el("skip").hidden = !skip;
});
el("skip").onclick = () => window.zoke.window("skip");
