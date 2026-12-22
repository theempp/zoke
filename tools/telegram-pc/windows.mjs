import {spawnSync} from 'node:child_process'
import {readFileSync, writeFileSync, renameSync, unlinkSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {createServer} from 'node:net'

function powershell(code, input) {
  const root = process.env.SystemRoot
  const result = spawnSync(join(root,'System32','WindowsPowerShell','v1.0','powershell.exe'),
    ['-NoLogo','-NoProfile','-Command',"$ErrorActionPreference='Stop'; "+code], {
      env:{SystemRoot:root, WINDIR:root, USERPROFILE:process.env.USERPROFILE,
        APPDATA:process.env.APPDATA, LOCALAPPDATA:process.env.LOCALAPPDATA, TEMP:process.env.TEMP,
        PATH:join(root,'System32')},
      encoding:'utf8',input,stdio:['pipe','pipe','ignore'],timeout:15000
    })
  if (result.status !== 0 || !result.stdout.trim()) throw Error()
  return result.stdout.trim()
}

function dpapi(method, input) {
  const output = powershell('Add-Type -AssemblyName System.Security; '+
    '$b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); '+
    '[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::'+method+
    '($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))',input.toString('base64'))
  return Buffer.from(output,'base64')
}

export function store(file) {
  return {
    load:() => JSON.parse(dpapi('Unprotect',readFileSync(file)).toString()),
    save(value) {
      const data = dpapi('Protect',Buffer.from(JSON.stringify(value)))
      const tmp = file+'.'+randomUUID()
      try {
        writeFileSync(tmp,data,{flag:'wx',flush:true})
        renameSync(tmp,file)
      } finally { try { unlinkSync(tmp) } catch {} }
    }
  }
}

// An OS-owned exclusive pipe disappears even on process death.
export function lock(name='zoke-hq-pc-v1') {
  return new Promise((resolve,reject) => {
    const server = createServer(socket => socket.destroy())
    server.once('error',reject)
    server.listen('\\\\.\\pipe\\'+name, () => resolve(() => server.close()))
  })
}
