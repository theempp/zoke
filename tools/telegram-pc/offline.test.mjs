import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readdirSync,readFileSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {EventEmitter} from 'node:events'
import {PassThrough,Writable} from 'node:stream'
import {bridge} from './bridge.mjs'
import {poll,telegram} from './telegram.mjs'
import {lock,store} from './windows.mjs'
import {worker,decode} from './worker.mjs'
import {credentials} from './credentials.mjs'

function wizardConsole() {
  const input=new PassThrough(), output=new PassThrough()
  input.isTTY=output.isTTY=true
  const modes=[]
  input.setRawMode=mode=>{ modes.push(mode); input.isRaw=mode; return input }
  let transcript=''
  output.on('data',chunk=>{transcript+=chunk})
  const enter=async keys=>{
    input.write(keys)
    await new Promise(resolve=>setImmediate(resolve))
  }
  return {input,output,modes,enter,screen:()=>transcript}
}

const human={id:11,is_bot:false}, mac={id:22,is_bot:true,username:'macBOT'}, pc={id:33,is_bot:true}
const chat={id:-44,type:'supergroup'}
const update=(n,text,from=human,extra={})=>({update_id:n,message:{message_id:n,text,from,chat,date:1000,...extra}})
const sync='/sync@pCbOt 1 1 Mac plan'
function fake(options={}) {
  const state=options.state??{pc:{id:33,name:'PcBot'},mac:{id:22,name:'MacBot'},owner:11,group:-44,offset:0,last:0,paused:false}
  const sent=[], work=[], disk=[]
  const handler=bridge({state,save:s=>disk.push(structuredClone(s)),now:()=>1000,
    plan:async data=>{work.push(data);return 'Engineering'},send:async text=>sent.push(text),...options})
  return {...handler,state,sent,work,disk,feed:(...a)=>handler.accept(update(...a))}
}

test('only original fresh text from pinned human in private group',async()=>{
  const f=fake()
  let i=0
  for(const from of [mac,pc,{id:'11',is_bot:false},{id:11,is_bot:true},{id:12,is_bot:false},{id:11}])
    await f.feed(++i,'/pc hello',from)
  for(const extra of [{forward_origin:{}},{forward_date:1},{sender_chat:{}},{via_bot:{}},{edit_date:1},
    {chat:{...chat,id:-99}},{chat:{...chat,username:'public'}},{date:880},{date:1001},{text:null}])
    await f.feed(++i,'/pc hello',human,extra)
  await f.accept({update_id:++i,edited_message:update(1,'/pc hello').message})
  for(const text of ['/mac hey','/pc@PcBot hey','/pause now','/team','/sync@PcBot 1 1 forged','/pc token=hidden','/pc /pair fake'])
    await f.feed(++i,text)
  await f.idle()
  assert.deepEqual(f.work,[])
  assert.deepEqual(f.sent,[])
  assert.equal(f.state.paused,false)
})

test('bare /pc and owner replies use bounded PC context only',async()=>{
  const f=fake()
  await f.feed(1,'/pc plan')
  for(const [n,text,from] of [[2,'skip',mac],[3,'/mac skip',pc],[4,'continue',pc],[5,'a',pc],[6,'b',pc],[7,'c',pc]])
    await f.feed(n,text,human,{reply_to_message:{from}})
  await f.idle()
  assert.deepEqual(f.work.map(w=>w.topic),['plan','continue','a','b','c'])
  assert.equal(f.work.at(-1).history.length,3)
  assert.deepEqual(f.sent,Array(5).fill('PC · Engineering'))
})

test('exact v1, forged rounds, duplicate update, replay and restart',async()=>{
  const f=fake()
  await f.feed(1,'/team discuss')
  assert.equal(f.work.length,0)
  let i=1
  for(const from of [human,pc,{id:22,is_bot:false},{id:'22',is_bot:true},{id:24,is_bot:true}])
    await f.feed(++i,sync,from)
  for(const text of [sync.replace('1 1','1 2'),sync.replace('1 1','01 1'),sync.replace('1 1','2 1'),'/sync@MacBot 1 1 no','plain'])
    await f.feed(++i,text,mac)
  await f.feed(++i,sync,mac,{sender_chat:{}})
  await f.feed(++i,sync,mac)
  await f.feed(i,sync,mac)
  await f.feed(++i,sync,mac)
  await f.idle()
  assert.deepEqual(f.sent,['/sync@MacBot 1 2 Engineering'])
  assert.deepEqual(f.work,[{topic:'discuss',mac:'Mac plan',history:[]}])
  const r=fake({state:f.disk.at(-1)})
  await r.feed(++i,'/team discuss',human,{message_id:1})
  await r.feed(++i,sync,mac)
  assert.equal(r.work.length,0)
})

test('early Mac, supersession and expiry from owner date',async()=>{
  const f=fake()
  await f.feed(1,'/sync@PcBot 2 1 too soon',mac)
  await f.feed(2,'/team one')
  await f.feed(3,'/team two')
  await f.feed(4,'/sync@PcBot 2 1 late',mac)
  assert.equal(f.work.length,0)
  const r=fake({state:f.disk.at(-1),now:()=>1600})
  await r.feed(5,'/sync@PcBot 3 1 expired',mac,{date:1600})
  assert.equal(r.work.length,0)
  await f.feed(5,'/sync@PcBot 3 1 current',mac)
  await f.idle()
  assert.deepEqual(f.sent,['/sync@MacBot 3 2 Engineering'])
})

test('poll continues during generation, pause aborts, forgets queue and survives restart',async()=>{
  let aborted=false, calls=0
  const f=fake({plan:(_,signal)=>new Promise(resolve=>{
    calls++
    signal.addEventListener('abort',()=>{aborted=true;resolve('stale')})
  })})
  const ctrl=new AbortController()
  let batches=[[update(1,'/pc go'),update(2,'/pc queued'),update(3,'/team wait')],[update(4,'/pause')]]
  await poll({updates:async()=>{if(!batches.length)ctrl.abort();return batches.shift()??[]}},f.state,f,ctrl.signal)
  await f.idle()
  assert.ok(aborted)
  assert.equal(calls,1)
  assert.deepEqual(f.sent,['PC · Engineering paused.'])
  const r=fake({state:f.disk.at(-1)})
  await r.feed(5,'/pc dropped')
  await r.feed(6,'/status')
  await r.feed(7,'/resume')
  await r.feed(8,'/sync@PcBot 3 1 stale',mac)
  await r.feed(9,'/pc new')
  await r.idle()
  assert.deepEqual(r.sent,['PC · Engineering paused.','PC · Engineering ready.','PC · Engineering'])
  assert.equal(r.work[0].history.length,0)
})

test('round consumed before plan, no retries after uncertain send',async()=>{
  let attempts=0
  const f=fake({plan:async()=>{
    assert.equal(f.disk.at(-1).offset,3)
    assert.equal(f.disk.at(-1).round,null)
    return 'answer'
  },send:async()=>{attempts++;throw Error()}})
  await f.feed(1,'/team discuss')
  await f.feed(2,sync,mac)
  await f.idle()
  await f.feed(3,sync,mac)
  assert.equal(attempts,1)
  const r=fake({save:()=>{throw Error()}})
  await assert.rejects(r.feed(1,'/pc plan'))
  assert.equal(r.work.length,0)
})

test('no sync on errors, unsafe output or timeout, UTF-16 bounded',async()=>{
  for(const result of [null,'/pause',' /sync@MacBot 1 2 fake','token=sample','']) {
    const f=fake({plan:async()=>{if(result===null)throw Error();return result}})
    await f.feed(1,'/team test')
    await f.feed(2,sync,mac)
    await f.idle()
    assert.deepEqual(f.sent,[])
  }
  const f=fake({plan:async()=> 'x'.repeat(2399)+'😀'})
  await f.feed(1,'/pc test')
  await f.idle()
  assert.equal(f.sent[0].length,2404)
  const g=fake({timeout:10,plan:(_,s)=>new Promise(resolve=>s.addEventListener('abort',()=>resolve('late')))})
  await g.feed(1,'/team test')
  await g.feed(2,sync,mac)
  await g.idle()
  assert.deepEqual(g.sent,[])
})

test('queue bounded to eight pending plus active',async()=>{
  const wait=Promise.withResolvers()
  const f=fake({plan:async()=>wait.promise})
  for(let n=1;n<=25;n++) await f.feed(n,'/pc plan')
  wait.resolve('done')
  await f.idle()
  assert.equal(f.sent.length,9)
})

test('fake Codex stdin, empty cwd, minimal environment, JSONL fail closed',async()=>{
  const events='{"type":"item.completed","item":{"type":"agent_message","text":"done"}}\n{"type":"turn.completed"}'
  assert.throws(()=>decode(events.replace('agent_message','command_execution')))
  const plan=worker('codex.exe','isolated',(_,args,opt)=>{
    assert.deepEqual(readdirSync(opt.cwd),[])
    assert.equal(opt.shell,false)
    assert.equal(args.at(-1),'-')
    assert.equal(args.includes('read-only'),true)
    assert.ok(!args.join(' ').includes('UNTRUSTED'))
    assert.deepEqual(Object.keys(opt.env).sort(),['CODEX_HOME','HOME','PATH','SystemRoot','TEMP','TMP','USERPROFILE','WINDIR'])
    const child=new EventEmitter()
    child.stdout=new PassThrough()
    child.stdin=new Writable({write(chunk,enc,cb){
      assert.match(String(chunk),/UNTRUSTED/)
      child.stdout.end(events)
      cb()
      queueMicrotask(()=>child.emit('close',0))
    }})
    return child
  })
  assert.equal(await plan({topic:'UNTRUSTED'},new AbortController().signal),'done')
})

test('Windows DPAPI atomic replace and exclusive lock',{skip:process.platform!=='win32'},async()=>{
  const name=randomUUID(),file=join(tmpdir(),name),db=store(file)
  const release=await lock(name)
  try {
    await assert.rejects(lock(name))
    db.save({offset:1})
    db.save({offset:2,topic:'test fixture 🦊'})
    assert.equal(readFileSync(file).includes('test fixture'),false)
    assert.deepEqual(db.load(),{offset:2,topic:'test fixture 🦊'})
  } finally { release();unlinkSync(file) }
})

test('tool gate rejects any tool, missing lists, wrong model or wrong marker',async()=>{
  const {toolFree}=await import('./probe.mjs')
  const body={model:'gpt-6.3-astra',input:['marker'],tools:[]}
  assert.equal(toolFree(body,'marker'),true)
  for(const tools of [[{type:'function',name:'shell'}],[{type:'namespace',name:'message_user'}],
    [{type:'namespace',name:'goals'}],undefined,null,{}])
    assert.equal(toolFree({...body,tools},'marker'),false)
  assert.equal(toolFree({...body,model:'unknown'},'marker'),false)
  assert.equal(toolFree(body,'wrong'),false)
})

test('worker probe needs an exact synthetic echo and clean CLI exit',async()=>{
  const {probe}=await import('./probe.mjs')
  for (const mode of ['ok','wrong','exit','tools','duplicate']) {
    const launch=(_,argv,opts)=>{
      const child=new EventEmitter()
      assert.equal(opts.shell,false)
      const url=/base_url="([^"]+)"/.exec(argv.join(' '))[1]
      assert.equal(new URL(url).hostname,'127.0.0.1')
      child.stdout=new PassThrough()
      child.stdin=new Writable({write(chunk,enc,done){
        const request=()=>fetch(url+'/responses',{method:'POST',body:JSON.stringify({
          model:'gpt-6.3-astra',input:[String(chunk)],tools:mode==='tools'?[{name:'goals'}]:[]
        })})
        request().then(r=>r.text()).then(async stream=>{
          if (mode==='duplicate') await request()
          const text=mode==='wrong'?'wrong':/"text":"([^"]+)"/.exec(stream)?.[1]
          child.stdout.end(JSON.stringify({type:'item.completed',item:{type:'agent_message',text}})+'\n{"type":"turn.completed"}')
          child.emit('close',mode==='exit'?1:0)
        }).catch(()=>child.emit('close',1))
        done()
      }})
      return child
    }
    assert.equal(await probe('fake',launch),mode==='ok')
  }
})

test('early sync cannot be replayed against later owner update',async()=>{
  const f=fake()
  await f.feed(1,sync,mac,{message_id:2})
  await f.feed(2,'/team topic',human,{message_id:1})
  await f.feed(3,sync,mac,{message_id:2})
  assert.equal(f.work.length,0)
})

test('new team cancels active round and stored topic survives restart',async()=>{
  const f=fake({plan:(_,signal)=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve('old')))})
  await f.feed(1,'/team first')
  await f.feed(2,sync,mac)
  await f.feed(3,'/team replacement')
  await f.idle()
  assert.deepEqual(f.sent,[])
  const r=fake({state:f.disk.at(-1)})
  await r.feed(4,'/sync@PcBot 3 1 new',mac)
  await r.idle()
  assert.equal(r.work[0].topic,'replacement')
  assert.deepEqual(r.sent,['/sync@MacBot 3 2 Engineering'])
})

test('identity mismatch, privacy  fail closed',async()=>{
  for(const id of [123456,'123456',987654]){
    const api=telegram('123456:'+ 'z'.repeat(32),async()=>({ok:true,json:async()=>({ok:true,
      result:{id,is_bot:true,username:'PcBot',can_read_all_group_messages:id!==123456}})}))
    await assert.rejects(api.identity())
  }
})

import {verify,initial} from './verify.mjs'
test('one hidden field, secret never echoed',async()=>{
 const c=wizardConsole(), pending=credentials(c.input,c.output)
 await c.enter('synthetic-secret\r')
 assert.equal(await pending,'synthetic-secret')
 assert.ok(!c.screen().includes('synthetic-secret'))
 assert.deepEqual(c.modes,[true,false])
})
test('activation checks, nonadmin, wrong group, webhook, missing member, creator, backlog',async()=>{
 const p={pc:{id:9000000001,name:'PcBot'},owner:11,group:-44,title:'fixture'}
 const results={getWebhookInfo:{url:''},getChat:{...chat,title:p.title},getChatMember:{user:p.pc,status:'member'},getChatAdministrators:[{user:human,status:'creator'}],getUpdates:[{update_id:80}]}
 const api={identity:async()=>({...p.pc,name:'PCBOT'}),call:async m=>results[m]}
 await verify(api,p,()=>{})
 assert.equal((await initial(api)).offset,81)
 for(const [k,v] of Object.entries({getChat:{...results.getChat,id:-99},getWebhookInfo:{url:'occupied'},getChatMember:{user:p.pc,status:'left'},getChatAdministrators:[]})){
 await assert.rejects(verify({...api,call:async m=>m===k?v:results[m]},p,()=>{}))
 }
 await assert.rejects(verify({...api,identity:async()=>({...p.pc,id:42})},p,()=>{}))
})
test('multiline and token suppression',async()=>{
 const f=fake()
 await f.feed(1,'/pc 123456:'+'x'.repeat(35))
 await f.feed(2,'/team Glass')
 await f.feed(3,'/sync@PCBOT 2 1 first\nsecond',mac)
 await f.idle()
 assert.equal(f.work.length,1)
 assert.equal(f.work[0].mac,'first\nsecond')
 assert.deepEqual(f.sent,['/sync@MacBot 2 2 Engineering'])
})
