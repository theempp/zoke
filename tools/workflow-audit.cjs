const {execFileSync} = require('node:child_process')
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const refs = process.argv.slice(2)
const rows = (refs.length ? refs : ['HEAD','codex/zoki-backend']).map(ref => {
  const id = git('rev-parse','--verify','--end-of-options',ref+'^{commit}')
  const paths = git('ls-tree','-r','--name-only',id).split('\n')
  const skills = paths.filter(p => /^\.agents\/skills\/[^/]+\/SKILL\.md$/.test(p)).map(p => p.split('/')[2])
  const command = JSON.parse(git('show',id+':package.json')).scripts?.test || ''
  const direct = new Set(command.split(/\s+/))
  const omitted = paths.filter(p => /^tests\/[^/]+\.cjs$/.test(p) && p !== 'tests/fixture.cjs' && !direct.has(p))
  return {ref,commit:id.slice(0,7),skills,omitted}
})
const union = new Set(rows.flatMap(row => row.skills))
for (const row of rows) {
  console.log(row.ref,row.commit)
  console.log('Project skills:',row.skills.join(', ') || 'none')
  console.log('Only on other refs:',[...union].filter(s => !row.skills.includes(s)).join(', ') || 'none')
  console.log('Not named directly in npm test:',row.omitted.join(', ') || 'none')
}
