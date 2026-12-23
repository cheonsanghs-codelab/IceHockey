function rinkLink(push,offline){
 let socket,id=0
 const pending=new Map()
 function connect(){
  if(socket&&socket.readyState<2)return socket
  const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')
  ws.onmessage=e=>{
   if(socket!==ws)return
   const d=JSON.parse(e.data)
   if(d.rid){pending.get(d.rid)?.(d);return}
   if(d.g)push(d)
  }
  ws.onclose=()=>{
   if(socket!==ws)return
   socket=null
   for(const done of pending.values())done()
   offline()
  }
  return ws
 }
 function call(body){
  return new Promise((resolve,reject)=>{
   const ws=connect(),rid=++id
   const timeout=setTimeout(()=>{ws.close();pending.get(rid)?.()},5000)
   pending.set(rid,d=>{
    clearTimeout(timeout);pending.delete(rid)
    if(d)resolve(d);else reject(Error('서버 재연결 중'))
   })
   const send=()=>{if(pending.has(rid))ws.send(JSON.stringify({...body,rid}))}
   if(ws.readyState===1)send()
   else ws.addEventListener('open',send,{once:true})
  })
 }
 function input(body){
  if(socket?.readyState!==1||socket.bufferedAmount>32768)return false
  socket.send(JSON.stringify(body));return true
 }
 return {call,input}
}

// Shared by the admin and player pages on this origin.
function deviceId(){
 try{
  let id=localStorage.getItem('iceDevice')
  if(!/^[a-f0-9-]{36}$/.test(id||'')){
   id=crypto.randomUUID()
   localStorage.setItem('iceDevice',id)
  }
  return id
 }catch{return null}
}
