import {randomBytes} from 'node:crypto'
import {positive,original,privateGroup} from './bridge.mjs'
export const newCode=()=>randomBytes(16).toString('hex')
export function candidate(message,code,now,expires){
  if(!code || now>=expires || !original(message,now) || message.text!=='/pair '+code ||
     message.from?.is_bot!==false || !positive(message.from.id)) return
  return {group:message.chat.id,owner:message.from.id}
}
export function checkMe(me,pins){
  if(!positive(pins.self)||me.id!==pins.self||me.is_bot!==true||
      me.username?.toLowerCase()!==pins.mac.toLowerCase()||
      me.can_read_all_group_messages!==true||me.can_join_groups===false) throw Error()
}
export async function checkGroup(call,c){
  const ids={chat_id:c.group}
  const chat=await call('getChat',ids)
  if(!privateGroup(chat)||chat.id!==c.group||chat.title!=='Zoke HQ') throw Error()
  const member=await call('getChatMember',{...ids,user_id:c.peer})
  if(member.status!=='member'||member.user.id!==c.peer||member.user.is_bot!==true||
     member.user.username?.toLowerCase()!==c.username.toLowerCase()||
     await call('getChatMemberCount',ids)!==3 ||
     !(await call('getChatAdministrators',ids)).some(a=>a.status==='creator'&&a.user.id===c.owner&&a.user.is_bot===false)) throw Error()
}
async function readLine(prompt,input=process.stdin,output=process.stdout){
  if(!input.isTTY||!output.isTTY)throw Error()
  const raw=!!input.isRaw
  let value=''
  try{
    input.setRawMode(true)
    return await new Promise((resolve,reject)=>{
      function finish(result){
        input.off('data',onData)
        input.off('end',cancel)
        input.off('error',cancel)
        if(result)resolve(result)
        else reject(Error())
      }
      function cancel(){finish()}
      function onData(chunk){
        for(const ch of chunk.toString()){
          if(ch==='\r'||ch==='\n')return finish(value)
          if(ch==='\x7f'||ch==='\b')value=value.slice(0,-1)
          else if(!/[\w:-]/.test(ch)||value.length>=256)return cancel()
          else value+=ch
        }
      }
      input.on('data',onData).once('end',cancel).once('error',cancel)
      input.resume()
      output.write(prompt)
    })
  }finally{input.setRawMode(raw);input.pause();output.write('\n')}
}

export const poll = (call,offset) => call('getUpdates',{offset,timeout:20,allowed_updates:['message']})
export async function bind({confirm,read,api,pins,keep,store,present,now=()=>Math.floor(Date.now()/1000)}){

  await confirm('Before adding both bots, did you enable Bot-to-Bot Communication and disable Group Privacy for both?')
  const token=await read()
  const call=api(token)
  checkMe(await call('getMe'),pins)
  const code=newCode()
  const expires=now()+300
  present(code)
  let offset=0
  while(now()<expires){
    for(const u of await poll(call,offset)){
      offset=u.update_id+1
      const ids=candidate(u.message,code,now(),expires)
      if(!ids)continue
      const config={...pins,...ids,confirmed:true}
      await checkGroup(call,config)
      await confirm('Bind Zoke HQ group '+ids.group+' to owner '+ids.owner+'?')
      if(now()>=expires)throw Error()
      keep(token)
      store('state.json',{offset,paused:true})
      store('config.json',config)
      return
    }
  }
  throw Error()
}


export async function hidden(){
  const value=await readLine('Mac bot credential (hidden) > ')
  if(!/^\d+:[\w-]{20,}$/.test(value))throw Error()
  return value
}
export async function confirm(prompt){
  if(await readLine(prompt+' Type YES to confirm > ')!=='YES')throw Error()
}
