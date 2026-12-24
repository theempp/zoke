const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const git = (...args) => execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trimEnd();
process.chdir(git("rev-parse","--show-toplevel"));
const ref = (name,next) => {
  try { return git("rev-parse",name); }
  catch { console.error(name+" is unavailable, so any saved baseline is stale. Nothing was saved. "+next); process.exit(1); }
};
const branch = git("branch","--show-current");
if (!branch) throw Error("Select an owned branch before recording progress");
const dir = path.join(git("rev-parse","--git-common-dir"),"zoke-local",Buffer.from(branch).toString("hex"));
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).sort() : [];
const last = files.length && JSON.parse(fs.readFileSync(path.join(dir,files.at(-1))));
const names = git("ls-files","-z","-m","-d","-o","--exclude-standard").split("\0").filter(Boolean);
const edits = [...new Set(names)].sort().map(f=>[f,fs.existsSync(f) && fs.lstatSync(f).isFile()?git("hash-object","--no-filters","--",f):"-"]);
const state = {
  head:git("rev-parse","HEAD"),
  published:ref("@{u}","Compare local status manually, or set an upstream with git branch --set-upstream-to."),
  control:ref("origin/main:docs/Zoke-regroup.md","Run git fetch origin, then retry."),
  index:git("diff","--cached","--raw","--no-abbrev","-z","HEAD"),
  edits
};
const [mode="delta",...args] = process.argv.slice(2);
if (mode === "save") {
  if (args.length) throw Error("No free text. Keep evidence in ignored storage.");
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,Date.now()+".json"), JSON.stringify(state),{flag:"wx",mode:0o600});
  console.log("Saved local baseline",branch,state.head);
} else if (mode === "delta") {
  if (!last) console.log("No local baseline. Read checkpoint and inspect status.");
  else {
    const changes = Object.keys(state).filter(k=>JSON.stringify(last[k])!==JSON.stringify(state[k]));
    console.log(branch,new Date(Number(files.at(-1).split(".")[0])).toISOString(),changes.join(", ") || "unchanged");
    for (const key of ["head","published","control"])
      if (changes.includes(key)) console.log(key,last[key].slice(0,10),"->",state[key].slice(0,10));
    if (changes.includes("edits")) {
      const before = new Map(last.edits), after = new Map(edits);
      console.log([...new Set([...before.keys(),...after.keys()])].filter(f=>before.get(f)!==after.get(f)).length,"changed local paths. Inspect git status privately.");
    }
  }
} else throw Error("Use save or delta");
