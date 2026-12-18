// Only messages that this browser sent successfully or actually received.
// No server-wide chat archive, private keys or voice data are stored here.
export const CHAT_LIMIT=300
export function mergeChatHistory(previous,incoming,limit=CHAT_LIMIT){
  const messages=new Map()
  for(const item of [...(Array.isArray(previous)?previous:[]),...(Array.isArray(incoming)?incoming:[])]){
    if(!item||!Number.isSafeInteger(item.actor)||item.actor<=0||!Number.isFinite(item.at)||item.at<=0||
      !(item.scope==='street'||typeof item.scope==='string'&&/^community:[0-2]$/.test(item.scope)||Number.isSafeInteger(item.scope)&&item.scope>0)||
      typeof item.text!=='string'||!item.text.trim()||typeof item.name!=='string')continue
    const id=typeof item.id==='string'&&/^[a-f0-9-]{36}$/.test(item.id)?item.id:null
    const clean={actor:item.actor,at:item.at,scope:item.scope,name:item.name.slice(0,40),text:item.text.slice(0,140),...(id?{id}:{})}
    messages.set(clean.actor+':'+clean.scope+':'+(id||clean.at),clean)
  }
  return [...messages.values()].sort((a,b)=>a.at-b.at).slice(-limit)
}
export function readChatHistory(storage,key){
  try{return mergeChatHistory([],JSON.parse(storage.getItem(key)||'[]'))}catch{return []}
}
export function saveChatHistory(storage,key,messages){
  const merged=mergeChatHistory(readChatHistory(storage,key),messages)
  try{storage.setItem(key,JSON.stringify(merged));return {messages:merged,saved:true}}
  catch{return {messages:merged,saved:false}}
}
