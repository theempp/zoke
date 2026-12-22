import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join,dirname,isAbsolute} from 'node:path'

const config='<Configuration><Networking>Disable</Networking><ClipboardRedirection>Disable</ClipboardRedirection>'+
  '<AudioInput>Disable</AudioInput><VGpu>Disable</VGpu></Configuration>'

function wsb(...args) {
  const out=execFileSync('wsb.exe',[...args,'--raw'],{
    encoding:'utf8',timeout:120000,windowsHide:true,stdio:['ignore','pipe','ignore']}).trim()
  return out ? JSON.parse(out) : {}
}

function run(exe) {
  if (!isAbsolute(exe) || !/\\codex\.exe$/i.test(exe)) throw Error()
  const base=join(import.meta.dirname,'.probe')
  mkdirSync(base,{recursive:true})
  const stage=mkdtempSync(join(base,'isolated-'))
  const input=join(stage,'input'), output=join(stage,'output')
  try {
    mkdirSync(input)
    mkdirSync(output)
    copyFileSync(exe,join(input,'codex.exe'))
    copyFileSync(process.execPath,join(input,'node.exe'))
    for (const file of ['guest.mjs','worker.mjs','probe.mjs','planner.json'])
      copyFileSync(join(import.meta.dirname,file),join(input,file))
    const {Id}=wsb('start','--config',config)
    if (!/^[a-f0-9-]{36}$/i.test(Id)) throw Error()
    try {
      wsb('share','--id',Id,'-f',input,'-s','C:\\input')
      wsb('share','--id',Id,'-f',output,'-s','C:\\output','-w')
      const cmd='cmd.exe /d /c "mkdir C:\\work && cd /d C:\\work && copy /y C:\\input\\* . >nul && node.exe guest.mjs > C:\\output\\result.txt"'
      const {ExitCode}=wsb('exec','--id',Id,'-r','System','-c',cmd)
      if (ExitCode!==0 || readFileSync(join(output,'result.txt'),'utf8').trim()!=='PASS') throw Error()
      console.log('PASS | Windows Sandbox networking disabled | loopback only | zero tools | synthetic reply verified')
    } finally { wsb('stop','--id',Id) }
  } finally {
    if (dirname(stage)===base && stage.startsWith(join(base,'isolated-')))
      rmSync(stage,{recursive:true,force:true,maxRetries:3})
  }
}

try { run(process.argv[2]) }
catch {
  console.error('Isolation check failed. Verify Windows Sandbox and Codex availability. Keep Telegram offline.')
  process.exitCode=1
}
