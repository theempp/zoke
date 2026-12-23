const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const target = process.argv[2];
if (!target) throw Error("Supply a second local checkout");
function inventory(dir) {
  const base = path.join(dir,".agents","skills");
  const files = new Map();
  for (const name of fs.readdirSync(base)) {
    const file = path.join(base,name,"SKILL.md");
    if (fs.existsSync(file)) files.set(name,fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n"));
  }
  return files;
}
const a = inventory(root), b = inventory(target);
for (const name of new Set([...a.keys(),...b.keys(),"regroup","visual-brief","zoke-engineering","zoke-qa","zoke-design-system","zoke-interactive-preview"])) {
  if (!a.has(name) || !b.has(name) || a.get(name)!==b.get(name)) {
    console.log("Review skill",name);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(a.size,"matching skill instructions");
