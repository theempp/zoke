import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as tick} from 'node:timers/promises'
import {bridge} from './bridge.mjs'
const config={owner:1,group:-3,peer:2,self:3,username:'PcBot',mac:'MacBot'}
function fixture(generate=async j=>j.phase,send,state={offset:0}){
  let time=1000,n=state.offset
  const sent=[],saved=[]
  const b=bridge(config,state,s=>saved.push(structuredClone(s)),send??(async x=>sent.push(x)),generate,()=>time)
  const msg=(text,extra={},id=1)=>b.receive({update_id:++n,message:{message_id:n,date:time,chat:{id:-3,type:'group'},from:{id,is_bot:id===2},text,...extra}})
  return {msg,sent,saved,state,advance:t=>time+=t}
}
test('only original private group text aged 0 to 119 seconds',async()=>{
  const a=fixture()
  for(const x of [{date:1001},{date:880},{edit_date:999},{forward_date:999},{external_reply:{}},{is_automatic_forward:true},{via_business_bot:{}},{sender_chat:{}},{chat:{id:-3,type:'supergroup',username:'public'}},{chat:{id:-3,type:'channel'}}]) a.msg('/mac x',x)
  a.msg('/pause',{date:880})
  a.msg('/mac accepted',{date:881})
  await tick()
  assert.deepEqual(a.sent,['Mac · direct'])
})
test('reject premature, malformed, mismatched and oversized sync',async()=>{
 const a=fixture()
 a.msg('/team x')
 const prefix='/sync@MacBot 1 2 '
 a.msg(prefix+'early',{},2)
 await tick()
 for(const s of ['  /sync@MacBot 1 2 x','/sync@MacBot 01 2 x','/sync@MacBot 1 1 x','/sync@Wrong 1 2 x','/sync@MacBot 1 2','/SYNC@MacBot 1 2 x',prefix+'  ',prefix+'x'.repeat(2401)])a.msg(s,{},2)
 assert.equal(a.state.round?.waiting,true)
 a.msg('/sync@maCBot 1 2 ok',{},2)
 assert.equal(a.saved.at(-1).round.waiting,false)
 await tick()
 assert.deepEqual(a.sent,['/sync@PcBot 1 1 proposal','Mac · summary'])
})
test('owner timestamp expiry and supersession prevent replay',async()=>{
 const a=fixture()
 a.msg('/team x')
 await tick()
 a.msg('/team y',{date:999})
 await tick()
 a.msg('/sync@MacBot 1 2 old',{},2)
 a.advance(599)
 a.msg('/sync@MacBot 2 2 expired',{},2)
 a.msg('/team replay',{message_id:2})
 await tick()
 assert.equal(a.sent.length,2)
})
test('secret patterns blocked before model, history and output',async()=>{
 let calls=0
 const secret='123456:'+ 'a'.repeat(28)
 const a=fixture(async()=>{calls++;return secret})
 for(const s of [secret,'sk-proj-'+'x'.repeat(36),'password=hidden','Bearer dummyvalue','/pair '+'b'.repeat(24)])a.msg('/mac '+s)
 a.msg('/team safe')
 await tick()
 assert.equal(calls,1)
 assert.ok(!JSON.stringify(a.saved).includes(secret))
 assert.equal(a.sent.length,1)
 assert.ok(!a.sent[0].startsWith('/sync'))
})
test('ambiguous proposal delivery never opens a round or retries',async()=>{
 let calls=0
 const a=fixture(undefined,async()=>{calls++;return false})
 a.msg('/team x')
 await tick()
 a.msg('/sync@MacBot 1 2 late',{},2)
 await tick()
 assert.equal(calls,1)
 assert.ok(!a.state.round)
})
test('queue bounded, context four exchanges, UTF16 limit, plain commands inert',async()=>{
 const a=fixture(async()=>'/pause'+'😀'.repeat(1300))
 for(let i=0;i<7;i++)a.msg('/mac x')
 await tick()
 assert.equal(a.sent.filter(x=>x.startsWith('Mac queue')).length,2)
 assert.ok(a.sent.slice(2).every(x=>x.startsWith('Mac · /pause')&&x.slice(6).length<=2400&&x.isWellFormed()))
 assert.equal(a.state.history.length,4)
 assert.ok(!a.state.paused)
})
test('pause during pre-send privacy check suppresses unsent proposal',async()=>{
 let finish
 const delivered=[]
 const a=fixture(undefined,async(text,valid=()=>true)=>{
   if(text.startsWith('/sync'))await new Promise(r=>finish=r)
   if(valid())delivered.push(text)
 })
 a.msg('/team x')
 await tick()
 a.msg('/pause')
 finish()
 await tick()
 assert.deepEqual(delivered,['Mac paused. Pending work discarded.'])
})
test('consumption durable before summary generation, replay after crash denied',async()=>{
 let snapshot
 const a=fixture(async job=>{
   if(job.phase==='summary')snapshot=structuredClone(a.saved.at(-1))
   return job.phase
 })
 a.msg('/team topic')
 await tick()
 a.msg('/sync@MacBot 1 2 pc',{},2)
 assert.equal(snapshot.offset,3)
 assert.equal(snapshot.round.waiting,false)
 const b=fixture(undefined,undefined,snapshot)
 b.msg('/sync@MacBot 1 2 pc',{},2)
 await tick()
 assert.deepEqual(b.sent,[])
})
test('untrusted reply, bare commands only and paused restart',async()=>{
 const a=fixture()
 for(const text of ['/mac@MacBot x','/team@MacBot x','/pc x','/status@MacBot','/resume@MacBot','/pause@MacBot','/sync@MacBot 1 2 x'])a.msg(text,{reply_to_message:{from:{id:3,is_bot:true}}})
 a.msg('hello',{reply_to_message:{from:{id:3,is_bot:false}}})
 a.msg('/pause')
 const b=fixture(undefined,undefined,a.saved.at(-1))
 b.msg('/status')
 b.msg('/team ignored')
 b.msg('/resume')
 b.msg('/mac new')
 await tick()
 assert.equal(a.sent.length,1)
 assert.deepEqual(b.sent,['Mac · paused','Mac ready for new requests.','Mac · direct'])
})
test('120 second deadline aborts model and emits no sync',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 let signal
 const a=fixture((job,h,s)=>new Promise((resolve,reject)=>{
   signal=s
   s.addEventListener('abort',()=>reject(Error()))
 }))
 a.msg('/team pending')
 t.mock.timers.tick(119999)
 assert.equal(signal.aborted,false)
 t.mock.timers.tick(1)
 assert.equal(signal.aborted,true)
 await tick()
 assert.equal(a.sent.length,1)
 assert.ok(!a.sent[0].startsWith('/sync'))
 assert.ok(!a.state.round)
})
test('both bots record same decimal root and topic, exactly two wire turns',async()=>{
 const jobs=[]
 const mac=fixture(async job=>{jobs.push(job);return job.phase==='proposal'?'plan':'final'})
 const owner={message_id:390124,text:'/team design'}
 const pc={root:String(owner.message_id),topic:owner.text.slice(6)}
 mac.msg(owner.text,{message_id:owner.message_id})
 await tick()
 assert.equal(mac.state.round.topic,pc.topic)
 assert.deepEqual(mac.sent,['/sync@PcBot '+pc.root+' 1 plan'])
 const response='/sync@MacBot '+pc.root+' 2 assessment'
 mac.msg(response,{message_id:390126},2)
 await tick()
 mac.msg(response,{message_id:390128},2)
 await tick()
 assert.deepEqual(jobs[1],{phase:'summary',text:'design',root:390124,pc:'assessment'})
 assert.deepEqual(mac.sent.slice(1),['Mac · final'])
 assert.ok(!mac.state.round)
})
