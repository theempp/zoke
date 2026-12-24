const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const cwd = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"workflow-"));
const call = (cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:"utf8",stdio:"pipe"});
const git = (...args)=>call("git",...args);
const helper = (...args)=>call(process.execPath,path.join(__dirname,"handoff.cjs"),...args);
try {
  git("init","-b","main");
  fs.mkdirSync(path.join(cwd,"docs"));
  const file = path.join(cwd,"docs","Zoke-regroup.md");
  fs.writeFileSync(file,"control");
  git("add","docs");
  git("-c","user.name=Fixture","-c","user.email=fixture@example.invalid","commit","-m","fixture");
  git("remote","add","origin",".");
  git("update-ref","refs/remotes/origin/main","HEAD");
  git("branch","--set-upstream-to=origin/main");
  assert.match(helper(),/No local baseline/);
  fs.writeFileSync(file,"private example");
  helper("save");
  assert.match(helper(),/unchanged/);
  fs.writeFileSync(file,"changed private example");
  assert.match(helper(),/1 changed local paths/);
  assert.doesNotMatch(helper(),/private example|Zoke-regroup/);
  git("add","docs");
  assert.match(helper(),/index/);
  assert.throws(()=>helper("save","private example"));
  git("switch","-c","other");
  git("branch","--set-upstream-to=origin/main");
  assert.match(helper(),/No local baseline/);
  git("branch","--unset-upstream");
  assert.throws(()=>helper(),/stale[^]*set-upstream-to/);
  console.log("Handoff cases passed");
} finally {
  fs.rmSync(cwd,{recursive:true,force:true});
}
