import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {positive,username} from './bridge.mjs'

// Keep the same console reader in raw mode across both visible and hidden fields.
// No child process competes for stdin, and no entered lines go into history.
export async function credentials(input=process.stdin,output=process.stdout) {
  if (!input.isTTY || !output.isTTY || typeof input.setRawMode !== 'function') throw Error()
  let hidden=true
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
    process.title='PC planner | Waiting for token'; output.write(label+' (hidden, Enter to submit, Ctrl+C to cancel) ')
    try {
      return await terminal.question('',{signal:cancel.signal})
    } finally { process.title='PC planner'; output.write('\n') }
  }
  try { return (await secret('New Juliet token')).trim() }
  finally { terminal.close(); display.end(); input.pause() }
}
