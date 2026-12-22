import {setTimeout as delay} from 'node:timers/promises'
import {original, positive, seconds, username} from './bridge.mjs'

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
      if (!r.ok || data.ok !== true) throw Number(data.error_code)
      return data.result
    } catch (code) { throw Object.assign(Error('Telegram unavailable'),{code:Number.isInteger(code)?code:0}) }
  }
  return {
    call, async identity() {
      const me = await call('getMe',{})
      if (!positive(me.id) || !me.is_bot || !username(me.username) ||
          me.id !== Number(token.split(':')[0]) || me.can_read_all_group_messages !== true) throw Error()
      return {id:me.id,name:me.username}
    },
    async privateGroup(id) {
      const chat = await call('getChat',{chat_id:id})
      return chat.id === id && positive(-id) && ['group','supergroup'].includes(chat.type) &&
        !chat.username && !chat.active_usernames?.length
    },
    async updates(offset,signal) {
      const batch = await call('getUpdates',{offset,timeout:20,limit:20,allowed_updates:['message']},signal)
      if (!Array.isArray(batch)) throw Error()
      return batch
    },
    send:(group,text,signal) => call('sendMessage',{chat_id:group,text,link_preview_options:{is_disabled:true}},signal)
  }
}

export async function poll(api,state,handler,signal) {
  let offline=false; while (!signal.aborted) {
    let batch
    try { batch = await api.updates(state.offset,signal) }
    catch (e) {
      if ([401,404,409,403].includes(e.code)) throw e; if (!signal.aborted) {offline=true;console.log('Disconnected. Retrying...')}; if (!signal.aborted) await delay(3000,undefined,{signal}).catch(()=>{})
      continue
    }
    if(offline){console.log('Reconnected. Listening.');offline=false} for (const update of batch) {
      if (signal.aborted) break
      await handler.accept(update)
    }
  }
}
