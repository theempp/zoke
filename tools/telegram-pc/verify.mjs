export async function verify(api,p,stage){
 const {group:chat_id,pc,owner}=p
 stage('Token, bot identity or group reading')
 const me=await api.identity()
 if(me.id!==pc.id || me.name.toLowerCase()!==pc.name.toLowerCase()) throw Error()
 stage('Webhook conflict or webhook check')
 if((await api.call('getWebhookInfo',{})).url!=='') throw Error()
 stage('Private group identity or visibility')
 const c=await api.call('getChat',{chat_id})
 if(c.id!==chat_id || c.title!==p.title || !['group','supergroup'].includes(c.type)||c.username||c.active_usernames?.length) throw Error()
 stage('Bot membership')
 const m=await api.call('getChatMember',{chat_id,user_id:pc.id})
 if(m.user.id!==pc.id || !['member','administrator'].includes(m.status)) throw Error()
 stage('Human creator check')
 if(!(await api.call('getChatAdministrators',{chat_id})).some(a=>a.status==='creator'&&a.user.id===owner&&a.user.is_bot===false)) throw Error()
}
export async function initial(api){
 const batch=await api.call('getUpdates',{offset:-1,limit:1,timeout:0,allowed_updates:['message']})
 if(!Array.isArray(batch)||batch.length>1||batch.length&&!Number.isSafeInteger(batch[0].update_id)) throw Error()
 return {offset:batch.length?batch[0].update_id+1:0,last:0,paused:false,round:null}
}
