import {networkInterfaces} from 'node:os'
import {check} from './worker.mjs'
import {probe} from './probe.mjs'

const addresses=Object.values(networkInterfaces()).flat()
if (!addresses.some(i=>i.address==='127.0.0.1') ||
    addresses.some(i=>!i.internal || !['127.0.0.1','::1'].includes(i.address))) throw Error()
const exe='C:/work/codex.exe'
check(exe,process.cwd())
if (!await probe(exe)) throw Error()
console.log('PASS')
