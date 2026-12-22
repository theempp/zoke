export const seconds = () => Math.floor(Date.now() / 1000)
export const positive = n => Number.isSafeInteger(n) && n > 0
export const username = s => typeof s === 'string' && /^[a-z][a-z0-9_]{1,28}bot$/i.test(s)
const suspect = /[0-9]{5,}:[\w-]{15,}|(?:sk-|gh[opusr]_|github_pat_|xox[baprs]-|AKIA)[\w-]{10,}|-----BEGIN [\w ]*PRIVATE KEY|(?:password|passwd|secret|token|api[_ -]?key|authorization|cookie)\s*[:=]|bearer\s+\S+|\/pair\b|[\u0000\u202a-\u202e\u2066-\u2069]/i
export const safe = s => typeof s === 'string' && !!s.trim() &&
  !suspect.test(s.normalize('NFKC').replace(/\p{Cf}/gu,'')) && !/[\u202a-\u202e\u2066-\u2069]/.test(s)

export function original(m, now) {
  return positive(m?.message_id) && positive(m.date) && m.date <= now && now - m.date < 120 &&
    Number.isSafeInteger(m.chat?.id) && m.chat.id < 0 &&
    ['group','supergroup'].includes(m.chat.type) && !m.chat.username &&
    positive(m.from?.id) && typeof m.text === 'string' && m.text.length <= 4096 &&
    !Object.keys(m).some(k => k.startsWith('forward_') || [
      'sender_chat','via_bot','edit_date','is_automatic_forward','author_signature',
      'sender_business_bot','business_connection_id','external_reply','is_from_offline','via_business_bot'
    ].includes(k))
}

function plain(raw) {
  if (!safe(raw)) throw Error()
  const result = raw.trim().slice(0,2400).replace(/[\uD800-\uDBFF]$/, '').trim()
  if (!result || /^[/／]/m.test(result.replace(/^[\s\p{Cf}]+/gmu, ''))) throw Error()
  return result
}

// One caller feeds updates in Telegram order. Only the pump awaits generation.
export function bridge({state, save, plan, send, now = seconds, timeout = 120000}) {
  const {owner, group, mac, pc} = state
  let active, queue = [], history = [], running, stopped = false
  function cancel(all) {
    queue = all ? [] : queue.filter(j => !j.root)
    if (all || active?.root) active?.controller.abort()
    if (all) history = []
  }
  async function pump() {
    while (queue.length && !stopped) {
      const job = queue.shift()
      const controller = new AbortController()
      active = {...job, controller}
      const {signal} = controller
      const deadline = performance.now()+timeout
      const alive = () => !signal.aborted && performance.now() < deadline && (!job.root || now() < job.until)
      const timer = setTimeout(() => controller.abort(), Math.min(timeout,
        job.until ? Math.max(0,(job.until-now())*1000) : timeout))
      try {
        if (!alive()) continue
        let body = job.notice
        let answer
        if (!body) {
          try {
            answer = plain(await plan({topic:job.topic, mac:job.mac, history}, signal))
            body = job.root ? '/sync@'+mac.name+' '+job.root+' 2 '+answer : answer
          } catch {
            if (job.root) continue
            body = 'Engineering could not complete this request.'
          }
        }
        if (!alive()) continue
        await send(job.root ? body : 'PC · '+body, signal) // never retry an uncertain delivery
        if (answer && alive()) history = [...history, {topic:job.topic.slice(0,600), answer:answer.slice(0,800)}].slice(-3)
      } catch {
        // Do not log Telegram URLs, model data or provider errors.
      } finally {
        clearTimeout(timer)
        active = null
      }
    }
  }
  function enqueue(job) {
    if (job.notice) { void send('PC · '+job.notice,AbortSignal.timeout(15000)).catch(()=>{}); return } if (queue.length >= 8) return
    queue.push(job)
    if (!running) start()
  }
  function start() {
    running = pump().finally(() => { running = null; if (queue.length) start() })
  }
  async function accept(u) {
    if (stopped || !Number.isSafeInteger(u?.update_id) || u.update_id < state.offset) return
    const m = u.message, t = now()
    state.offset = u.update_id + 1
    if (state.round?.until <= t) state.round = null
    let job
    if (original(m,t) && m.chat.id === group && m.message_id > state.last) {
      const text = m.text; const sensitive = s => !safe(s) || [group,owner,pc.id,mac.id,pc.name,mac.name].some(v=>String(v).length>6 && s.toLowerCase().includes(String(v).toLowerCase()))
      if (m.from.is_bot === false && m.from.id === owner) {
        state.last = m.message_id
        if (text === '/pause' || text === '/resume') {
          if (text === '/pause' || state.paused) {
            cancel(true)
            state.round = null
          }
          state.paused = text === '/pause'
          job = {notice:state.paused ? 'Engineering paused.' : 'Engineering ready.'}
        } else if (text === '/status') {
          job = {notice:state.paused ? 'Engineering paused.' : state.round ? 'Engineering waiting for Mac.' : 'Engineering ready.'}
        } else if (!state.paused) {
          const cmd = /^\/(pc|team) ([\s\S]+)$/.exec(text)
          const reply = m.reply_to_message?.from
          const topic = cmd ? cmd[2].trim() : reply?.is_bot === true && reply.id === pc.id &&
            !text.trimStart().startsWith('/') ? text.trim() : ''
          if (cmd?.[1] === 'team') {
            cancel(false)
            state.round = !sensitive(topic) ? {root:String(m.message_id), topic, until:m.date+600} : null
          } else if (!sensitive(topic)) job = {topic}
        }
      } else if (m.from.is_bot === true && m.from.id === mac.id && m.from.username?.toLowerCase() === mac.name.toLowerCase() && m.message_id > (state.lastMac ?? 0)) {
        state.lastMac = m.message_id
        const match = /^\/sync@([a-zA-Z0-9_]+) ([1-9]\d*) 1 ([\s\S]+)$/.exec(text)
        if (!state.paused && match && match[1].toLowerCase() === pc.name.toLowerCase() &&
            state.round?.root === match[2] && m.date >= state.round.until-600) {
          if (!sensitive(match[3])) job = {...state.round, mac:match[3].trim()}
          state.round = null
        }
      }
    }
    try { await save(state) } catch { stop(); throw Error('Storage unavailable') }
    if (job && !stopped) enqueue(job)
  }
  function stop() { stopped = true; cancel(true) }
  return {accept, stop, idle:async () => { while (running) await running }}
}
