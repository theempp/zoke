// Loads SKILL.md folder packages from a skills/ directory.
const fs = require("node:fs"), path = require("node:path");
const yaml = require("js-yaml");

const TEXT = new Set([".md", ".txt", ".json", ".py", ".js", ".cjs", ".mjs", ".ts", ".css", ".html", ".yml", ".yaml", ".csv"]);
const BODY_LIMIT = 24000, FILE_LIMIT = 4000, FILES_LIMIT = 12000;

function parse(raw) {
  const text = String(raw || "").replace(/^\uFEFF/, "");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: text.trim() };
  let meta = {};
  try { meta = yaml.load(match[1]) || {}; } catch { meta = {}; }
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) meta = {};
  return { meta, body: match[2].trim() };
}

function walk(dir, root = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, root));
    else if (entry.isFile()) out.push(path.relative(root, full).split(path.sep).join("/"));
  }
  return out.sort();
}

function helpers(dir, files) {
  const parts = [];
  let used = 0;
  for (const rel of files) {
    if (rel === "SKILL.md" || rel === "README.md") continue;
    const ext = path.extname(rel).toLowerCase();
    if (!TEXT.has(ext)) { parts.push(`- ${rel}`); continue; }
    let body = "";
    try { body = fs.readFileSync(path.join(dir, rel), "utf8"); } catch { continue; }
    const slice = body.slice(0, FILE_LIMIT);
    const block = `<file path=${JSON.stringify(rel)}>\n${slice}${body.length > FILE_LIMIT ? "\n[File cut here because of its length]" : ""}\n</file>`;
    if (used + block.length > FILES_LIMIT) { parts.push(`- ${rel}`); continue; }
    used += block.length;
    parts.push(block);
  }
  return parts;
}

function loadDir(root) {
  if (!root || !fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).flatMap((entry) => {
    const dir = path.join(root, entry.name), file = path.join(dir, "SKILL.md");
    if (!fs.existsSync(file)) return [];
    const { meta, body } = parse(fs.readFileSync(file, "utf8"));
    const name = String(meta.name || entry.name).trim().slice(0, 80) || entry.name;
    const detail = String(meta.description || "").replace(/\s+/g, " ").trim().slice(0, 2000);
    const files = walk(dir);
    return [{ id: "pkg:" + entry.name, name, detail, package: entry.name, body: body.slice(0, BODY_LIMIT), files, helpers: helpers(dir, files), packaged: true }];
  });
}

function roots(extra) {
  return [...new Set([extra, path.join(__dirname, "skills"), path.join(__dirname, "..", "..", "skills")].filter(Boolean))];
}

function load(extra) {
  const found = new Map();
  for (const root of roots(extra)) for (const skill of loadDir(root)) if (!found.has(skill.id)) found.set(skill.id, skill);
  return [...found.values()];
}

function prompt(skill) {
  if (!skill) return "";
  if (!skill.packaged) return `- ${skill.name}: ${skill.detail || ""}`.trim();
  const files = skill.helpers?.length ? "\nHelper files:\n" + skill.helpers.join("\n") : "";
  return `## ${skill.name}\n${skill.detail || ""}\n\n${skill.body || ""}${files}`.trim();
}

module.exports = { parse, load, loadDir, prompt, roots };
