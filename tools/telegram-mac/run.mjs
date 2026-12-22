import fs from 'node:fs'
import {homedir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {checkMe,checkGroup,hidden,bind,poll,confirm} from './access.mjs'
import {verifiedWorker} from './worker.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {bridge} from './bridge.mjs'

const home = homedir()+'/.zoke-hq-mac'
export function store(file,data) {
  fs.writeFileSync(file+'.new',JSON.stringify(data),{mode:0o600,flush:true})
  fs.renameSync(file+'.new',file)
}
function api(token) {
  return async (method,args={}) => {
    const response = await fetch('https://api.telegram.org/bot'+token+'/'+method,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args),
      redirect:'error',signal:AbortSignal.timeout(method==='getUpdates'?35000:9000)
    })
    const data = await response.json()
    if (!response.ok || data.ok!==true) throw Error()
    return data.result
  }
}
const pins={self:9285588066,mac:'romeosirbot',username:'Julietmaambot',peer:9247833358}
function keychain(action,input){
  const r=spawnSync('/usr/bin/swift',[import.meta.dirname+'/keychain.swift',action],{
    input,encoding:'utf8',stdio:['pipe','pipe','ignore']
  })
  if(r.status!==0)throw Error()
  return r.stdout
}
async function start(mode){
  if(Number(process.versions.node.split('.')[0])<22)throw Error()
  if(!['pair','listen'].includes(mode))throw Error()
  const generate=await verifiedWorker()
  if(mode==='pair'){
    await bind({confirm,read:hidden,api,pins,keep:t=>keychain('save',t),store,
      present:code=>process.stdout.write('In the private group within five minutes, send /pair '+code+'\n')})
    console.log('Bound and paused. Start both listeners separately.')
    return
  }
  const config=JSON.parse(fs.readFileSync('config.json'))
  if('token' in config || config.confirmed!==true ||
    Object.entries(pins).some(([k,v])=>config[k]!==v))throw Error()
  const state=JSON.parse(fs.readFileSync('state.json'))
  const token=keychain('load')
  if(!/^\d+:[\w-]{20,}$/.test(token))throw Error()
  const call=api(token)
  async function verify(){
    checkMe(await call('getMe'),pins)
    await checkGroup(call,config)
  }
  const worker=bridge(config,state,s=>store('state.json',s),async (text,valid=()=>true)=>{
    try{
      await verify()
      if(!valid())return false
      await call('sendMessage',{chat_id:config.group,text,link_preview_options:{is_disabled:true}})
      return true
    }catch{
      console.error('Send blocked or unconfirmed. No automatic retry.')
      return false
    }
  },async (job,history,signal)=>{
    await verify()
    signal.throwIfAborted()
    return generate(job,history,signal)
  })
  for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>{worker.stop();process.exit()})
  let delay=1000
  try{
    await verify()
    console.log('Mac listening. Control-C stops this listener.')
    for(;;){
      let updates
      try{updates=await poll(call,state.offset);delay=1000}
      catch{await wait(delay);delay=Math.min(30000,delay*2);continue}
      if(updates.length)await verify()
      for(const update of updates)worker.receive(update)
    }
  }finally{worker.stop()}
}
export async function main(mode){
  try{
    process.umask(0o077)
    fs.mkdirSync(home,{recursive:true,mode:0o700})
    process.chdir(home)
    await start(mode)
  }
  catch{
    console.error('Mac stopped. Check isolation, private group, bot settings and local binding.')
    process.exitCode=1
  }
}
