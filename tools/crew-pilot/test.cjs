const assert = require('node:assert/strict')
const {plan, score} = require('./pilot.cjs')
assert.equal(plan.length,30)
const rows = plan.map(({id,arm,expected})=>({id,arm,route:expected,answer:'fixture',pass:true}))
const verdict = r=>score(r).decision
assert.equal(verdict([]),'inconclusive')
assert.equal(verdict(rows),'inconclusive')
const wins = rows.map(r=>({...r,pass:r.arm==='guided'}))
assert.equal(verdict(wins),'keep')
assert.equal(verdict(wins.slice(1)),'inconclusive')
assert.equal(verdict([...wins.slice(1),{...wins[0],answer:''}]),'inconclusive')
assert.throws(()=>score([...wins,wins[0]]))
assert.throws(()=>score([{...wins[0],pass:'false'}]))
const loss = structuredClone(rows)
loss.find(r=>r.arm==='guided').route='None'
assert.equal(verdict(loss),'revise')
assert.equal(score(loss).output.loss,0)
assert.equal(score(loss).routing.loss,1)
const failed = wins.map(r=>r.arm==='guided'?{id:r.id,arm:r.arm,error:'timeout'}:r)
assert.equal(score(failed).failed,15)
assert.equal(verdict(failed),'inconclusive')
console.log('fixture assertions passed')
const regression = structuredClone(rows)
regression.find(r=>r.id===2 && r.arm==='guided').pass=false
assert.equal(score(regression).output.loss,1)
assert.equal(verdict(regression),'revise')
assert.equal(score([]).routing.unknown,15)
assert.equal(score(wins).output.win,15)
assert.equal(score(failed).output.unknown,15)
assert.throws(()=>score([{...rows[0],id:99}]))
for(let i=0;i<30;i+=2){
 const [base,guided]=plan.slice(i,i+2).sort((a,b)=>a.arm.localeCompare(b.arm))
 assert.equal(guided.prompt.split('\n').filter(s=>!s.startsWith('Optional checklist')).join('\n'),base.prompt)
 assert.equal(base.expected,base.id%3?'Command Design Engineering Intelligence Quality'.split(' ')[Math.floor(i/6)]:'None')
}
console.log('pair and regression checks passed')

const checklist = require('./checklist.cjs')
assert.match(checklist('Simulate a Home flow from a payment result to its history.'), /card.*thread/)
assert.match(checklist('Name a fruit with a stone.'), /one valid example/)
for (const task of ['Name a project owner for review.', 'Review my home insurance.', 'Patch live checkout.', 'Name a Home tile.']) {
  assert.equal(checklist(task), checklist('Report status.'))
}
const {execFileSync} = require('node:child_process')
const scoped = JSON.parse(execFileSync(process.execPath,[require.resolve('./pilot.cjs'),'plan-scoped']))
assert.equal(scoped.length,plan.length)
for (const [i,row] of scoped.entries()) {
  const original = plan[i]
  const lines = original.prompt.split('\n')
  if (row.arm==='guided') lines[1]=checklist(lines.at(-1))
  assert.deepEqual(row,{id:original.id,arm:original.arm,prompt:lines.join('\n')})
}
console.log('scoped prompts passed')
assert.match(checklist('Describe a Home card for a split shipment.'), /Design.*card.*thread/)
assert.match(checklist('Name a prime number between 30 and 40.'), /unrelated.*None.*one valid example/i)
assert.match(checklist('Reconcile project assignments. Who owns posters?'), /Command.*previous.*current/)
assert.match(checklist('Audit an alert that must appear within 4 seconds.'), /Quality.*limit.*observed/)
for (const task of ['Build a timer in seconds.', 'Audit a roster for accessibility.', 'Reconcile budget totals.']) {
  assert.equal(checklist(task), checklist('Report status.'))
}

const selectCrew = require('./select-crew.cjs')
assert.equal(selectCrew('Draft a public notice.', '', 'None'), 'Intelligence')
assert.equal(selectCrew('Audit a public notice.', '', 'Quality'), 'Quality')
assert.equal(selectCrew('Describe a Home card with a headline.', 'Design', 'Design'), 'Design')
assert.equal(selectCrew('Add two integers.', '', 'None'), 'None')
