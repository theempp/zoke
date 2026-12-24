// Builds the interface into app/ui. Everything ships as local files; nothing loads from the network.
const fs = require("fs"), path = require("path"), es = require("esbuild"), postcss = require("postcss"), tw = require("tailwindcss");
process.chdir(__dirname);
const out = path.join(__dirname, "..", "app", "ui"), modules = path.join(__dirname, "..", "node_modules"), read = (f) => fs.readFileSync(f, "utf8");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "assets"), { recursive: true });
for (const f of fs.readdirSync("assets")) fs.copyFileSync("assets/" + f, path.join(out, "assets", f));
const fonts = ["inter", "dm-sans", "space-grotesk", "outfit", "jetbrains-mono", "newsreader"].map((f, i) => {
  const name = `${f}-latin-wght-normal.woff2`;
  fs.copyFileSync(path.join(modules, "@fontsource-variable", f, "files", name), path.join(out, "assets", name));
  return `@font-face{font-family:F${i};font-weight:100 900;src:url(assets/${name})}`;
}).join("");
const colors = Object.fromEntries(["background", "foreground", "primary", "primary-foreground", "muted", "muted-foreground", "card", "card-foreground", "popover", "popover-foreground", "accent", "accent-foreground", "border", "ring", "input", "destructive"].map((k) => [k, `rgb(var(--z-${k}) / <alpha-value>)`]));
const files = [0, 1, 2, 4, 5, 9, 12, 16].map((n) => `--p${n}:url(assets/${n}.jpg)`).join(";") + ";--cast:url(assets/cast.png)";
(async () => {
  es.buildSync({ absWorkingDir: __dirname, entryPoints: ["./app.tsx"], jsx: "automatic", target: "chrome140", bundle: true, minify: true, outfile: path.join(out, "app.js"), define: { "process.env.NODE_ENV": '"production"' } });
  const css = await postcss([tw({ darkMode: "class", content: ["./ui/*.tsx", "./app.tsx"], theme: { extend: { colors } } })]).process("@tailwind base;@tailwind components;@tailwind utilities;", { from: undefined });
  fs.writeFileSync(path.join(out, "app.css"), `${css.css}${fonts}:root{${files}}` + ["design.css", "vista.css", "home.css", "desktop.css"].map(read).join("\n"));
  fs.writeFileSync(path.join(out, "index.html"), '<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Zoke</title><link rel=stylesheet href=app.css><body><div id=root></div><script src=app.js></script></body></html>');
  for (const f of ["boot.html", "boot.js"]) fs.copyFileSync(f, path.join(out, f));
  // The frame has its own sandboxed origin, so its fonts stay inline and only its pictures are files.
  const more = files.split(";").slice(1, 8).join(";") + ";";
  let page = read("workspace.html").replaceAll(/data:image\/jpeg;base64,\{\{([\w.-]+)\}\}/g, "assets/$1").replace(/--p1:url\([^)]*\);--p2:url\([^)]*\);/, more).replace(/\{\{([\w.-]+)\}\}/g, (_, f) => fs.readFileSync("assets/" + f).toString("base64"));
  if (!page.includes("/*BRIDGE*/")) throw Error("workspace.html lost its bridge marker");
  fs.writeFileSync(path.join(out, "workspace.html"), page.replace("/*BRIDGE*/", () => read("workspace.js")));
  console.log("Interface built");
})().catch((e) => { console.error(e); process.exit(1); });
