import {bridge} from './bridge.mjs'
import {poll,privateChat} from './telegram.mjs'

// Inspect the entire batch before starting even its first command. A service
// message can reveal a join and departure between two identical snapshots.
function changed(update,state) {
  if (update.chat_member?.chat?.id===state.group || update.my_chat_member?.chat?.id===state.group) return true
  const m=update.message
  if (m?.migrate_from_chat_id===state.group) return true
  if (m?.chat?.id!==state.group) return false
  return !privateChat(m.chat) || ['new_chat_members','left_chat_member','migrate_to_chat_id'].some(k=>k in m) ||
    (m.from && ![state.owner,state.pc.id,state.mac.id].includes(m.from.id))
}

export function protectedSession({api,state,save,plan,now}) {
  const ctrl=new AbortController()
  const {signal}=ctrl
  let failed=false
  const handler=bridge({state,save,plan,now,verify,
    send:(text,jobSignal)=>api.send(state.group,text,jobSignal)})

  function stop() {
    handler.stop()
    ctrl.abort()
  }
  function lockdown() {
    if (failed) return
    failed=true
    state.privacyLocked=true
    state.paused=true
    state.round=null
    stop()
    // The production store writes synchronously before control returns.
    save(state)
  }
  async function verify(jobSignal=signal) {
    signal.throwIfAborted()
    jobSignal.throwIfAborted()
    try {
      if (state.privacyVersion!==1 || state.privacyLocked ||
          await api.verifyGroup(state,jobSignal)!==true) throw Error()
    } catch {
      // A normal owner pause or supersession cancels only that job's check.
      if (!signal.aborted && !jobSignal.aborted) lockdown()
      throw Error()
    }
    signal.throwIfAborted()
    jobSignal.throwIfAborted()
  }
  async function updates(offset) {
    const batch=await api.updates(offset,signal)
    if (batch.some(u=>changed(u,state))) throw Error()
    await verify()
    return batch
  }
  async function run() {
    try {
      await verify()
      await poll({updates},state,handler,signal)
    } catch {
      if (!signal.aborted) lockdown()
    } finally {
      stop()
      await handler.idle()
    }
    if (failed) throw Error('Privacy check failed')
  }
  return {run,stop}
}
