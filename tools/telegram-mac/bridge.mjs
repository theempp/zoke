export const positive = n => Number.isSafeInteger(n) && n > 0
export const privateGroup = c => positive(-c?.id) && ['group','supergroup'].includes(c.type) &&
  !c.username && !c.active_usernames?.length && !c.linked_chat_id && !c.location
export const original = (m,time) => privateGroup(m?.chat) && positive(m.message_id) &&
  positive(m.date) && time >= m.date && time-m.date < 120 && typeof m.text === 'string' &&
  !Object.keys(m).some(k=>/^(forward_|via_|sender_chat|edit_date|is_automatic_forward|external_reply|business_connection_id|sender_business_bot|reply_to_story|guest_query_id)/.test(k))
export const sensitive = text => /\d{4,}:[\w-]{16,}|sk-[\w-]{12,}|gh[pousr]_[\w]+|github_pat_|-----BEGIN .*PRIVATE KEY|bearer\s+\S+|(?:password|secret|token|api[_ -]?key)\s*["']?\s*[:=]|\/pair\s+\S+/i.test(text.normalize('NFKC').replace(/\p{Cf}/gu,''))

export function bridge(config, state, save, send, generate, now = () => Math.floor(Date.now()/1000)) {
  const {owner, group, peer, username, self} = config
  if (![owner,peer,self,-group].every(positive) || new Set([owner,peer,self]).size!==3 ||
      !Number.isSafeInteger(state.offset) || state.offset<0) throw Error()
  if (state.history && sensitive(JSON.stringify(state.history))) delete state.history
  if (state.round && (state.paused || !state.round.waiting || sensitive(state.round.topic))) delete state.round
  let current, pending = [], generation = 0
  const alive = root => state.round?.id === root && state.round.until > now()
  function cancel() {
    generation++
    current?.abort()
    pending = []
    delete state.round
  }
  function enqueue(job) {
    if (pending.length >= 4) return false
    pending.push(job)
    void pump()
    return true
  }
  async function pump() {
    if (current || !pending.length) return
    const job = pending.shift()
    const epoch = generation
    current = new AbortController()
    const timeout=setTimeout(()=>current.abort(),120000)
    const valid = () => epoch === generation && (!job.root || alive(job.root))
    let outgoing, exchange
    try {
      if (!valid()) return
      const answer = await generate(job, state.history ?? [], current.signal)
      if (!valid()) return
      current.signal.throwIfAborted()
      const body = answer.trim().slice(0,2400).toWellFormed()
      if (!body || sensitive(answer)) throw Error()
      outgoing = job.phase === 'proposal'
        ? '/sync@' + username + ' ' + job.root + ' 1 ' + body
        : 'Mac · ' + body
      exchange={input:job.text, answer:body}
    } catch {
      if (!valid()) return
      outgoing = 'Mac could not finish. Check the local worker and retry.'
    } finally {
      clearTimeout(timeout)
      try {
        if (outgoing && valid()) {
          let delivered=false
          try { delivered=(await send(outgoing,valid)) !== false } catch { /* ambiguous, never retry */ }
          if (valid()) {
            if (delivered && exchange) state.history=[...(state.history??[]),exchange].slice(-4)
            if (job.phase==='proposal' && delivered && exchange) state.round.waiting=true
            else if (job.root) delete state.round
            save(state)
          }
        }
      } finally {
        current=null
        void pump()
      }
    }
  }
  return {
    stop: cancel,
    receive(update) {
      if (!Number.isSafeInteger(update.update_id) || update.update_id < state.offset) return
      state.offset = update.update_id + 1
      const m=update.message
      if (!original(m,now()) || m.chat.id!==group || sensitive(m.text) || m.message_id <= (state.last??0)) return save(state)
      state.last=m.message_id
      const t=m.text
      const human = m.from?.id === owner && m.from.is_bot === false
      if (human && t === '/pause') {
        cancel()
        state.paused=true
        save(state)
        return send('Mac paused. Pending work discarded.')
      }
      if (human && t==='/resume') {
        state.paused=false
        save(state)
        return send('Mac ready for new requests.')
      }
      save(state)
      if (human && t === '/status') return send('Mac · ' + (state.paused ? 'paused' :
        current ? 'working' : state.round?.until > now() ? 'waiting for PC' : 'ready'))
      if (state.paused) return
      if (human) {
        const cmd = t.trimEnd().match(/^\/(team|mac)\s+([\s\S]+)$/)
        if (cmd?.[1] === 'team') {
          cancel()
          state.round = {id:m.message_id, topic:cmd[2], until:m.date+600}
          save(state)
          enqueue({phase:'proposal', root:m.message_id, text:cmd[2]})
        } else if (cmd || (t.trim() && !t.trimStart().startsWith('/') && m.reply_to_message?.from?.id === self && m.reply_to_message.from.is_bot===true)) {
          if (!enqueue({phase:'direct', text:cmd?.[2] ?? t})) return send('Mac queue full. Try again shortly.')
        }
      } else if (m.from?.id === peer && m.from.is_bot === true) {
        const match = t.match(/^\/sync@(\w+) ([1-9]\d*) 2 (\S[\s\S]*)$/)
        if (!match || match[3].length>2400 || match[1].toLowerCase() !== config.mac.toLowerCase() ||
            String(state.round?.id)!==match[2] || !alive(Number(match[2])) || !state.round.waiting) return
        state.round.waiting = false
        save(state)
        if (!enqueue({phase:'summary', root:state.round.id, text:state.round.topic, pc:match[3].slice(0,2400)}))
          return send('Mac queue full. Please restart the team round.')
      }
    }
  }
}
