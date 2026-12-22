import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {credentials} from './credentials.mjs'
import {check,worker} from './worker.mjs'
import {probe} from './probe.mjs'
import {store,lock} from './windows.mjs'
import {telegram,poll} from './telegram.mjs'
import {verify,initial} from './verify.mjs'
import {bridge} from './bridge.mjs'
import {setTimeout as wait} from 'node:timers/promises'
process.chdir(import.meta.dirname)
process.title='PC planner'
let stage='Already open or local lock'
async function main(){
 const release=await lock()
 try {
 stage='Codex version or isolation'
 const exe=execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-Command','(Get-Command codex.exe -ErrorAction Stop).Source'],{encoding:'utf8',windowsHide:true}).trim()
 const home=join(process.env.USERPROFILE,'.codex')
 check(exe,home)
 if(!await probe(exe)) throw Error()
 stage='Local encrypted settings'
 const p=store('pins.bin').load(), db=store('state.bin'), key=store('key.bin')
 const previous=existsSync('state.bin')?db.load():null
 let saved=existsSync('key.bin')&&!process.argv.includes('--replace')
 for(;;){
 stage='Hidden console input'
 const token=saved?key.load():await credentials()
 let api
 stage='Token format'
 try{
 api=telegram(token)
 await verify(api,p,s=>stage=s)
 }catch(e){
 console.log(stage+' failed. Check settings and connection.')
 if(!stage.startsWith('Token') && e.code!==401) throw Error()
 saved=false
 continue
 }
 stage='Activation backlog or competing poller'
 const state={...previous??await initial(api),...p}
 stage='Encrypted storage'
 db.save(state)
 if(!saved) key.save(token)
 const ctrl=new AbortController()
 const handler=bridge({state,save:s=>db.save(s),plan:worker(exe,home),
 send:(text,signal)=>api.send(p.group,text,signal).catch(e=>{console.log('Delivery unconfirmed. No retry.');throw Error()})})
 const stop=()=>{ctrl.abort();handler.stop()}
 process.once('SIGINT',stop)
 console.log('Connected. Listening. '+(state.paused?'Paused.':'Ready.')+' Ctrl+C stops.')
 stage='Polling conflict, access or storage'
 try{await poll(api,state,handler,ctrl.signal);return}
 catch(e){if(e.code!==401)throw e; console.log('Authorization expired. Reopen to replace.');return}
 finally{stop();await handler.idle()}
 }
 }finally{release()}
}
main().catch(async()=>{console.log(stage+' failed. Stopped.');await wait(15000);process.exit(1)})
