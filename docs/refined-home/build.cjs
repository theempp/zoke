const fs = require("fs"),
  es = require("esbuild"),
  postcss = require("postcss"),
  tw = require("tailwindcss"),
  path = require("path");
const read = (f) => fs.readFileSync(f, "utf8"),
  data = (f, kind) =>
    "data:" + kind + ";base64," + fs.readFileSync(f).toString("base64");
let colors = {};
for (let key of [
  "background",
  "foreground",
  "primary",
  "primary-foreground",
  "muted",
  "muted-foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "accent",
  "accent-foreground",
  "border",
  "ring",
  "input",
  "destructive",
])
  colors[key] = "rgb(var(--z-" + key + ") / <alpha-value>)";
let fonts = [
  "inter",
  "dm-sans",
  "space-grotesk",
  "outfit",
  "jetbrains-mono",
  "newsreader",
]
  .map(
    (f, i) =>
      "@font-face{font-family:F" +
      i +
      ";font-weight:100 900;src:url(" +
      data(
        "node_modules/@fontsource-variable/" +
          f +
          "/files/" +
          f +
          "-latin-wght-normal.woff2",
        "font/woff2",
      ) +
      ")}",
  )
  .join("");
let files = [0, 1, 2, 4, 5, 9, 12, 16]
  .map(
    (n) =>
      "--p" + n + ":url(" + data("assets/" + n + ".jpg", "image/jpeg") + ")",
  )
  .join(";");
files +=
  ";--cast:url(" +
  data("assets/cast.png", "image/png") +
  ")";
let result = es.buildSync({
  entryPoints: ["app.tsx"],
  jsx: "automatic",
  target: "chrome120",
  bundle: true,
  write: false,
  minify: true,
  metafile: true,
  define: {
    VISTA_FIRST: JSON.stringify(require("./first.cjs")()),
    "process.env.NODE_ENV": '"production"',
  },
});
let bytes = Object.values(result.metafile.outputs)[0].inputs;
fs.writeFileSync(
  "compiled.json",
  JSON.stringify(
    Object.fromEntries(
      Object.entries(bytes).filter(([f]) => f.startsWith("ui/")),
    ),
    null,
    2,
  ),
);
postcss([
  tw({
    darkMode: "class",
    content: ["./ui/*.tsx", "./app.tsx"],
    theme: { extend: { colors } },
  }),
])
  .process("@tailwind base;@tailwind components;@tailwind utilities;", {
    from: undefined,
  })
  .then((css) => {
    let html = `<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-src about:; img-src data:; font-src data:; connect-src 'none'; form-action 'none'"><title>Zoke · Refined</title><style>${css.css}${fonts}:root{${files}}${read("design.css") + read("vista.css")+read("home.css")}</style><body><div id=root></div><script>${result.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`;
    fs.writeFileSync("index.html", html);
  });
