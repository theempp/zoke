import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {positive,username} from './bridge.mjs'

// Keep the same console reader in raw mode across both visible and hidden fields.
// No child process competes for stdin, and no entered lines go into history.
export async function credentials(input=process.stdin,output=process.stdout) {
  if (!input.isTTY || !output.isTTY || typeof input.setRawMode !== 'function') throw Error()
  let hidden=false
  const display=new Writable({write(chunk,encoding,done) {
    if (!hidden) output.write(chunk)
    done()
  }})
  const terminal=createInterface({input,output:display,terminal:true,historySize:0})
  const cancel=new AbortController()
  terminal.on('SIGINT',()=>cancel.abort())
  terminal.on('close',()=>cancel.abort())
  async function secret(label) {
    if (!input.isRaw) throw Error()
    hidden=true
    output.write(label+' (hidden, Enter to submit, Ctrl+C to cancel) ')
    try {
      const signal=AbortSignal.any([cancel.signal,AbortSignal.timeout(180000)])
      return await terminal.question('',{signal})
    } finally { output.write('\n') }
  }
  try {
    const {signal}=cancel
    if ((await terminal.question('Type READY when both settings are done on both bots. ',{signal})).trim()!=='READY') return
    const name=(await terminal.question('Mac bot username only ',{signal})).trim().replace(/^@/,'')
    if (!username(name)) throw Error()
    const digits=await secret('Mac ID, digits before the colon only. Never enter the Mac token.')
    const id=Number(digits)
    if (!/^[1-9]\d*$/.test(digits) || !positive(id)) throw Error()
    const token=await secret('PC token')
    return {name,id,token}
  } finally {
    terminal.close()
    display.end()
  }
}
