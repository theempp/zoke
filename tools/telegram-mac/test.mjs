import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bridge} from './bridge.mjs'
import {setImmediate as tick} from 'node:timers/promises'
import {mkdtempSync,readFileSync,statSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const config={owner:1,group:-3,peer:2,self:3,username:'PcBot',mac:'MacBot'}
function setup(generate=async j=>j.phase,state={offset:0}) {
  let time=1000, n=state.offset, saved
  const sent=[]
  const b=bridge(config,state,s=>saved=structuredClone(s),async t=>sent.push(t),generate,()=>time)
  function msg(text,id=1,extra={}) {
    const u={update_id:++n,message:{message_id:n,chat:{id:-3,type:'group'},date:time,from:{id,is_bot:id===2},text,...extra}}
    b.receive(u)
    return u
  }
  return {sent,msg,b,saved:()=>saved,expire:()=>time+=601}
}
test('owner to Mac to PC to Mac exactly once through restart',async()=>{
  const a=setup()
  a.msg('/team bins')
  await tick()
  assert.deepEqual(a.sent,['/sync@PcBot 1 1 proposal'])
  const b=setup(undefined,a.saved())
  const u=b.msg('/sync@MACBOT 1 2 ok',2)
  b.b.receive(u)
  b.msg('/sync@MacBot 1 2 again',2)
  await tick()
  assert.deepEqual(b.sent,['Mac · summary'])
})
test('deny untrusted group, owner, forward, peer, stale and wrong round',async()=>{
  const a=setup()
  a.msg('/mac x',5)
  for(const fields of [{chat:{id:-1}},{forward_origin:{}},{sender_chat:{}},{date:1},{via_bot:{}}]) a.msg('/mac x',1,fields)
  const root=a.msg('/team x').message.message_id
  await tick()
  const sync='/sync@MacBot '+root+' 2 answer'
  a.msg(sync,9,{from:{is_bot:true,id:9}})
  a.msg(sync,1)
  a.msg('/sync@MacBot 888 2 answer',2)
  a.expire()
  a.msg(sync,2)
  await tick()
  assert.equal(a.sent.length,1)
})
test('pause interrupts, discards queue and persists until resume',async()=>{
  let signal,finish
  const a=setup((j,h,s)=>new Promise(r=>{signal=s;finish=r}))
  a.msg('/team x')
  a.msg('/mac x')
  a.msg('/pause')
  assert.ok(signal.aborted)
  finish('late')
  await tick()
  assert.equal(a.sent.length,1)
  const b=setup(undefined,a.saved())
  b.msg('/mac x')
  b.msg('/resume')
  b.msg('hello',1,{reply_to_message:{from:{id:3,is_bot:true}}})
  await tick()
  assert.deepEqual(b.sent,['Mac ready for new requests.','Mac · direct'])
})
test('direct and team replacement do not trigger runaway replies',async()=>{
  const a=setup()
  a.msg('/pc no')
  a.msg('/team old')
  a.msg('/team new')
  await tick()
  assert.deepEqual(a.sent,['/sync@PcBot 3 1 proposal'])
})
import {probe,requireIsolation} from './worker.mjs'
import {candidate,newCode,checkMe,checkGroup} from './access.mjs'
import {spawnSync} from 'node:child_process'
test('real Mac CLI disconnected, explicit tools [] and decoded reply',async()=>{
  assert.equal(await probe(),0)
})
test('missing, multiple, tool-bearing and undecoded requests fail closed',()=>{
  for(const args of [[0,0],[2,0],[1,undefined],[1,1],[1,0,'wrong']]){
    assert.throws(()=>requireIsolation(args[0],args[1],args[2]??'ok','ok'))
  }
})
test('getMe numeric identity, type, privacy and case',()=>{
  const me={id:3,username:'MACBOT',is_bot:true,can_read_all_group_messages:true}
  checkMe(me,config)
  for(const x of [{id:4},{username:'wrong'},{is_bot:false},{can_read_all_group_messages:false},{can_join_groups:false}])
    assert.throws(()=>checkMe({...me,...x},config))
})
test('random code, no implicit binding, private negative group and expiry',()=>{
  const code=newCode()
  assert.notEqual(code,newCode())
  const m={date:100,message_id:1,from:{id:1,is_bot:false},chat:{id:-3,type:'group'},text:'/pair '+code}
  assert.deepEqual(candidate(m,code,100,101),{owner:1,group:-3})
  assert.equal(candidate(m,code,101,101),undefined)
  for(const x of [{text:'',group_chat_created:true},{text:'/pair '+newCode()},{forward_origin:{}},{chat:{type:'group',id:3}},{chat:{...m.chat,username:'public'}},{from:{id:1,is_bot:true}}])
    assert.equal(candidate({...m,...x},code,100,101),undefined)
})
test('private group becomes public, peer or creator changes',async()=>{
  const data={getChat:{id:-3,type:'supergroup',title:'Zoke HQ'},getChatMember:{status:'member',user:{id:2,is_bot:true,username:'PCBOT'}},getChatMemberCount:3,getChatAdministrators:[{status:'creator',user:{id:1,is_bot:false}}]}
  await checkGroup(async k=>data[k],config)
  for(const x of [{getChat:{...data.getChat,username:'public'}},{getChat:{...data.getChat,active_usernames:['public']}},{getChatMemberCount:4},{getChatAdministrators:[]},{getChatMember:{status:'member',user:{id:9,is_bot:true,username:'PcBot'}}}])
    await assert.rejects(checkGroup(async k=>({...data,...x})[k],config))
})
for(const mode of ['accept','cancel','blank','decline']){
 test('PTY hidden input and terminal restoration '+mode,()=>{
   const r=spawnSync('/usr/bin/python3',['terminal-test.py',mode],{timeout:12000,env:{PATH:process.env.PATH}})
   assert.equal(r.status,0,r.stderr.toString())
 })
}
test('busy listener lock excludes a second launcher',t=>{
 const dir=mkdtempSync(tmpdir()+'/lock-')
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=dir+'/lock'
 const r=spawnSync('/usr/bin/lockf',['-t','0',file,'/usr/bin/lockf','-t','0',file,'/usr/bin/true'])
 assert.equal(r.status,75)
})
import {bind} from './access.mjs'
for(const decline of [1,2,0]){
 test('fake setup, local confirmation '+(decline?'denied '+decline:'accepted once'),async()=>{
   const dummy='123456:'+'z'.repeat(29)
   let confirmed=0,code,reads=0,kept=0
   const files={}
   const chat={id:-3,type:'group',title:'Zoke HQ'}
   const user={id:1,is_bot:false}
   const fake=async method=>{
     const message={message_id:1,chat,from:user,text:'/pair '+code,date:100}
     const data={
       getMe:{id:3,username:'macbot',is_bot:true,can_read_all_group_messages:true},
       getUpdates:[{update_id:10,message},{update_id:11,message}],
       getChat:chat,getChatMemberCount:3,getChatAdministrators:[{status:'creator',user}],
       getChatMember:{status:'member',user:{id:2,is_bot:true,username:'pcbot'}}
     }
     if(!(method in data))throw Error()
     return data[method]
   }
   const run=bind({pins:config,now:()=>100,api:()=>fake,read:()=>{reads++;return dummy},
     present:value=>code=value,confirm:async prompt=>{
       if(++confirmed===2)assert.match(prompt,/group -3 to owner 1/)
       if(confirmed===decline)throw Error('denied')
     },keep:t=>{assert.ok(t===dummy);kept++},store:(f,s)=>files[f]=s})
   if(decline)await assert.rejects(run,/denied/)
   else await run
   assert.equal(reads,decline===1?0:1)
   assert.equal(kept,decline?0:1)
   assert.ok(!JSON.stringify(files).includes(dummy))
   if(!decline)assert.deepEqual(files['state.json'],{offset:11,paused:true})
   else assert.deepEqual(files,{})
 })
}
import {store} from './run.mjs'
test('offset and consumed round replaced together on private disk before generation',async t=>{
  const dir=mkdtempSync(tmpdir()+'/zoke-state-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=dir+'/state.json'
  const state={offset:2,last:1,round:{waiting:true,id:1,until:1500,topic:'x'}}
  store(file,state)
  const old=statSync(file)
  let observed
  const b=bridge(config,state,s=>store(file,s),async()=>true,async()=>{
    observed=JSON.parse(readFileSync(file,'utf8'))
    return 'done'
  },()=>1000)
  b.receive({update_id:2,message:{message_id:2,from:{id:2,is_bot:true},chat:{type:'group',id:-3},date:1000,text:'/sync@MacBot 1 2 answer'}})
  assert.notEqual(statSync(file).ino,old.ino)
  assert.equal(statSync(file).mode&0o777,0o600)
  assert.equal(observed.offset,3)
  assert.equal(observed.round.waiting,false)
  await tick()
  assert.ok(!JSON.parse(readFileSync(file,'utf8')).round)
})
