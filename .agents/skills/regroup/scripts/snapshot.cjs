const {execFileSync} = require('node:child_process')
function git(...args) {
  return execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024}).trimEnd()
}
const lines = s => s.split('\n').filter(Boolean)
const base = process.argv[2] || 'origin/main'
const oid = git('rev-parse','--verify','--end-of-options',base+'^{commit}')
console.log('Comparison base',base,oid)
const changed = new Map()
function record(name,files) {
  for(const file of files.split('\0').filter(Boolean)){
    if(!changed.has(file)) changed.set(file,new Set())
    changed.get(file).add(name)
  }
}
for(const row of lines(git('for-each-ref','--format=%(refname:short) %(objectname) %(upstream:track)','refs/heads','refs/remotes/origin'))){
  const [ref,tip] = row.split(' ')
  if(ref==='origin/HEAD'||ref==='origin') continue
  console.log(row,git('rev-list','--left-right','--count',oid+'...'+tip))
  if(ref.startsWith('origin/')){
    const local=ref.slice(7)
    if(git('branch','--list',local,'--format=%(objectname)')===tip) continue
  }
  if(tip!==oid) record(ref,git('diff','--name-only','-z',oid+'...'+tip))
}
for(const block of git('worktree','list','--porcelain','-z').split('\0\0').filter(Boolean)){
  const [dir,head,branch]=block.split('\0')
  const label=branch?.replace('branch refs/heads/','') || head
  const run=(...args)=>git('-C',dir.slice(9),...args)
  console.log('Checkout',label,head,run('status','-sb').split('\n')[0])
  const dirty=run('diff','--name-only','-z','HEAD')+run('ls-files','--others','--exclude-standard','-z')
  record(label,dirty)
  console.log('Pending paths',dirty.split('\0').filter(Boolean).length)
}
for(const [path,owners] of changed) if(owners.size>1) console.log('Inspect',path,[...owners].join(', '))
