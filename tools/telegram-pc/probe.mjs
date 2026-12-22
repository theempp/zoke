import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {worker,model} from './worker.mjs'

export function toolFree(body,marker) {
  return body.model === model && Array.isArray(body.input) &&
    JSON.stringify(body.input).includes(marker) && Array.isArray(body.tools) && body.tools.length === 0
}

// Complete a text-only turn so the real JSONL decoder is exercised too.
function respond(res,text) {
  const item={type:'message',role:'assistant',id:'msg_test',status:'completed',
    content:[{type:'output_text',text,annotations:[]}]}
  const response={id:'resp_test',object:'response',model}
  res.writeHead(200,{'Content-Type':'text/event-stream'})
  const events=[
    {type:'response.created',response:{...response,status:'in_progress',output:[]}},
    {type:'response.output_item.added',output_index:0,item:{...item,status:'in_progress',content:[]}},
    {type:'response.output_item.done',output_index:0,item},
    {type:'response.completed',response:{...response,status:'completed',output:[item]}}
  ]
  for (const event of events) res.write('event: '+event.type+'\ndata: '+JSON.stringify(event)+'\n\n')
  res.end()
}

export async function probe(exe,launch=spawn) {
  const marker=randomUUID(), answer=randomUUID()
  const home=mkdtempSync(join(tmpdir(),'zoke-probe-'))
  let pass=false, requests=0
  const server=createServer(async (req,res)=>{
    try {
      if (++requests!==1 || req.method!=='POST' || req.url!=='/'+marker+'/responses' || req.headers.authorization) return
      let body=''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body+=chunk
        if (body.length>1000000) return
      }
      if (!toolFree(JSON.parse(body),marker)) return
      pass=true
      respond(res,answer)
    } catch { pass=false }
    finally { if (!res.headersSent) res.writeHead(400).end() }
  })
  try {
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url='http://127.0.0.1:'+server.address().port+'/'+marker
    const provider='model_providers.offline={name="Offline",base_url="'+url+
      '",wire_api="responses",requires_openai_auth=false,request_max_retries=0,stream_max_retries=0}'
    const plan=worker(exe,home,(file,args,options)=>launch(file,
      [...args.slice(0,-1),'-c',provider,'-c','model_provider="offline"','-'],options))
    const reply=await plan({topic:marker,history:[]},AbortSignal.timeout(30000))
    return pass && requests===1 && reply===answer
  } catch { return false }
  finally {
    server.close()
    server.closeAllConnections()
    if (dirname(home)===tmpdir() && home.startsWith(join(tmpdir(),'zoke-probe-')))
      rmSync(home,{recursive:true,force:true,maxRetries:2})
  }
}
