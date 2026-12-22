import {createInterface} from 'node:readline/promises'
import {existsSync, mkdirSync} from 'node:fs'
import {join,isAbsolute} from 'node:path'
import {randomBytes} from 'node:crypto'
import {protectedSession} from './privacy.mjs'
import {check,worker} from './worker.mjs'
import {lock,store} from './windows.mjs'
import {credentials} from './credentials.mjs'
import {telegram,pair} from './telegram.mjs'
import {probe} from './probe.mjs'

async function ask(question) {
  const terminal = createInterface({input:process.stdin,output:process.stdout})
  try { return (await terminal.question(question+' ')).trim() }
  finally { terminal.close() }
}

function report(pc) { console.log('@'+pc.name+'  '+pc.id) }

async function setup(db) {
  console.log('Before adding either bot, enable Bot-to-Bot Communication Mode and disable Group Privacy for BOTH in BotFather.')
  const entry = await credentials()
  if (!entry) return
  const {name,id,token} = entry
  const api = telegram(token)
  const pc = await api.identity()
  if (pc.id === id || pc.name.toLowerCase() === name.toLowerCase()) throw Error()
  report(pc)
  console.log('Private group only. Include exactly yourself and both bots. Make the PC bot an administrator with minimal rights for membership updates.')
  if (await ask('Type PAIR to begin a five-minute pairing window.') !== 'PAIR') return
  const code = randomBytes(16).toString('hex')
  console.log('Send this once yourself in the private group\n/pair '+code)
  const binding = await pair(api,code,{pc,mac:{name,id}},async (owner,group) =>
    await ask('Verify owner '+owner+' and group '+group+'. Type BIND only if both match.') === 'BIND')
  db.save({token,state:binding})
  console.log('Paired. Setup has stopped. Choose Run separately.')
  report(pc)
}

async function main() {
  const [mode,exe] = process.argv.slice(2)
  if (process.platform !== 'win32' || Number(process.versions.node.split('.')[0]) < 22 ||
      !isAbsolute(exe) || !/\\codex\.exe$/i.test(exe)) throw Error()
  const release = await lock()
  try {
    const root = join(process.env.LOCALAPPDATA,'ZokeHQ','TelegramPC')
    const home = join(root,'planner')
    mkdirSync(home,{recursive:true})
    console.log(check(exe,home))
    if (mode === 'check') return
    if (mode === 'run') {
      if (!await probe(exe)) {
        console.error('Tool isolation could not be verified. Telegram remains disconnected.')
        process.exitCode = 1
        return
      }
      console.log('Synthetic request advertised zero tools.')

    }
    const file = join(root,'binding.dpapi'), db = store(file)
    if (!existsSync(file)) {
      if (mode !== 'setup') throw Error()
      return await setup(db)
    }
    const {token,state} = db.load()
    if (state.privacyLocked || state.privacyVersion!==1) {
      console.error('Privacy lock. Verify the private group and all three members locally before pairing again.')
      if (mode!=='setup') throw Error()
      if (await ask('Type REPAIR to replace this binding after successful new pairing.')==='REPAIR') return await setup(db)
      return
    }
    if (mode === 'setup') return report(state.pc)
    if (mode !== 'run') throw Error()
    const api = telegram(token)
    const me = await api.identity()
    if (me.id !== state.pc.id || me.name !== state.pc.name) throw Error()
    const session=protectedSession({api,state,save:()=>db.save({token,state}),plan:worker(exe,home)})
    process.on('SIGINT',session.stop)
    console.log('Checking private group and membership. Ctrl+C to stop.')
    try { await session.run() }
    finally { process.off('SIGINT',session.stop) }
  } finally { release() }
}

main().catch(() => {
  console.error('Stopped. Check the local guide, CLI version, single instance, Windows account, BotFather settings and pairing.')
  process.exitCode = 1
})
