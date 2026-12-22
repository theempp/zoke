import {original, positive, seconds, username} from './bridge.mjs'

export function privateChat(chat) {
  return Number.isSafeInteger(chat?.id) && chat.id < 0 &&
    ['group','supergroup'].includes(chat.type) && !('username' in chat) &&
    !('linked_chat_id' in chat) && !('location' in chat) &&
    (!('active_usernames' in chat) || (Array.isArray(chat.active_usernames) && !chat.active_usernames.length))
}

export function telegram(token, request=fetch) {
  if (!/^[1-9]\d{4,15}:[a-zA-Z0-9_-]{25,100}$/.test(token)) throw Error()
  async function call(method, body, signal) {
    const deadline = AbortSignal.timeout(35000)
    try {
      const r = await request('https://api.telegram.org/bot'+token+'/'+method, {
        method:'POST', redirect:'error', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body),signal:signal ? AbortSignal.any([deadline,signal]) : deadline
      })
      const data = await r.json()
      if (!r.ok || data.ok !== true) throw Error()
      return data.result
    } catch { throw Error('Telegram unavailable') }
  }
  return {
    async identity() {
      const me = await call('getMe',{})
      if (!positive(me.id) || !me.is_bot || !username(me.username) ||
          me.id !== Number(token.split(':')[0]) || me.can_read_all_group_messages !== true) throw Error()
      return {id:me.id,name:me.username}
    },
    async verifyGroup({group,owner,pc,mac},signal) {
      const ids=[owner,pc.id,mac.id]
      if (!ids.every(positive) || new Set(ids).size!==3 || !Number.isSafeInteger(group) || group>=0) throw Error()
      const body={chat_id:group}
      const deadline=AbortSignal.timeout(10000)
      const guard=signal ? AbortSignal.any([signal,deadline]) : deadline
      const [count,...members]=await Promise.all([
        call('getChatMemberCount',body,guard),
        ...ids.map(user_id=>call('getChatMember',{...body,user_id},guard))
      ])
      if (count!==ids.length) throw Error()
      for (const [index,member] of members.entries()) {
        const user=member?.user
        if (user?.id!==ids[index] || user.is_bot!==(index!==0) ||
            !['creator','administrator','member'].includes(member.status)) throw Error()
        if (index===1 && member.status!=='administrator') throw Error()
        if (index>0 && user.username?.toLowerCase()!==(index===1?pc:mac).name.toLowerCase()) throw Error()
      }
      const chat=await call('getChat',body,guard)
      if (!privateChat(chat) || chat.id!==group) throw Error()
      return true
    },
    async updates(offset,signal) {
      const batch = await call('getUpdates',{offset,timeout:20,limit:20,
        allowed_updates:['message','chat_member','my_chat_member']},signal)
      if (!Array.isArray(batch)) throw Error()
      return batch
    },
    send:(group,text,signal) => call('sendMessage',{chat_id:group,text,link_preview_options:{is_disabled:true}},signal)
  }
}

export async function pair(api,code,bots,confirm,now=seconds) {
  const start = now()
  let offset = 0
  while (now() < start+300) {
    for (const u of await api.updates(offset)) {
      offset = u.update_id+1
      const m = u.message
      if (!original(m,now()) || m.date < start || m.from.is_bot !== false || m.text !== '/pair '+code) continue
      const owner = m.from.id, group = m.chat.id
      const binding={...bots,owner,group,offset,last:m.message_id,paused:false,round:null}
      if (!privateChat(m.chat) || now() >= start+300 || await api.verifyGroup(binding)!==true ||
          !await confirm(owner,group) || now() >= start+300 ||
          await api.verifyGroup(binding)!==true || now() >= start+300) throw Error()
      return {...binding,privacyVersion:1}
    }
  }
  throw Error()
}

export async function poll(api,state,handler,signal) {
  while (!signal.aborted) {
    const batch = await api.updates(state.offset,signal)
    for (const update of batch) {
      if (signal.aborted) break
      await handler.accept(update)
    }
  }
}
