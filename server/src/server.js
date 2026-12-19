const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
const reply=(v,status=200)=>Response.json(v,{status,headers})
const random=()=>crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase()
function reset(r){
 const g=r.g=game(r.time,r.one)
 g.mode='lobby';g.coop=r.coop;g.n=['블루 펭귄','레드 폭스'];g.names=r.one?['','']:['','',...(r.coop?['폭스 AI','루비 AI']:['',''])]
 r.seats=Array.from({length:r.coop||r.one?2:4},()=>null)
 r.before=null;r.last=Date.now()
}
function fresh(){
 const r={code:random(),time:120,one:true,coop:false,rank:false,serial:Date.now(),auto:true}
 reset(r);return r
}
const live=g=>!['lobby','end'].includes(g.mode)
const onlineAt=(s,now)=>!!s&&now-s.seen<6500
function connected(r,now){return r.seats.every(s=>onlineAt(s,now))}
function start(r,now){
 const old=r.g,g=r.g=game(r.time,r.one)
 Object.assign(g,{coop:r.coop,n:old.n,names:old.names,id:++r.serial})
 r.last=now;r.seats.forEach(s=>s.ready=false)
}
function resume(r,now){
 r.last=now
 if(r.before==='goal')r.g.mode='goal'
 else{r.g.mode='count';r.g.wait=3;r.g.a.forEach(a=>{a.c=null;a.k=[0,0,false]})}
}
function advance(r,now){
 const g=r.g
 if(!live(g)||['paused','disconnect'].includes(g.mode))return
 if(!connected(r,now)){r.before=g.mode;g.mode='disconnect';return}
 const n=Math.min(390,Math.floor((now-r.last)*.06))
 for(let i=0;i<n;i++)tick(g,r.coop)
 r.last+=n*1000/60
}
const clean=s=>typeof s==='string'&&/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]{1,12}$/.test(s.trim())?s.trim():''
function act(r,b,admin,now){
 let g=r.g
 const {op}=b
 if(admin){
 if(op==='screen'){
 if(g.mode!=='lobby'||r.seats.some(Boolean)||typeof b.local!=='boolean')return '빈 대기실에서만 전환할 수 있습니다.'
 r.local=b.local
 }else if(op==='setup'){
 if(g.mode!=='lobby'||r.seats.some(Boolean))return '빈 대기실에서 변경할 수 있습니다.'
 if(!Number.isInteger(b.time)||b.time<10||b.time>600)return '경기 시간은 10~600초입니다.'
 if(b.one!==undefined&&typeof b.one!=='boolean'||b.one&&b.coop)return '경기 모드를 확인하세요.'
 r.one=!!b.one;r.time=b.time;r.coop=!!b.coop;r.rank=!r.coop&&!!b.rank;r.auto=!!b.auto;reset(r)
 }else if(op==='rotate'){r.code=random()}
 else if(op==='next'&&!live(g)){reset(r)}
 else if(op==='kick'&&Number.isInteger(b.i)&&r.seats[b.i]&&!live(g)){
 r.seats[b.i]=null;g.names[b.i]=''
 }else if(op==='start'&&g.mode==='lobby'&&connected(r,now)){start(r,now)}
 else if(op==='pause'&&['play','count','goal'].includes(g.mode)){r.before=g.mode;g.mode='paused'}
 else if(op==='resume'&&['paused','disconnect'].includes(g.mode)&&connected(r,now))resume(r,now)
 else if(['void','finish'].includes(op)&&live(g)){g.mode='end';g.invalid=op==='void'}
 else if(op!=='poll')return '현재 경기 상태와 접속 인원을 확인하세요.'
 return
 }
 if(typeof b.token!=='string'||!/^[-a-f0-9]{36}$/.test(b.token))return '세션이 잘못되었습니다.'
 let i=r.seats.findIndex(s=>s?.token===b.token)
 if(op==='join'&&i<0){
 if(g.mode!=='lobby')return '다음 경기 접수를 기다려 주세요.'
 if(b.format&&b.format!==(r.one?'one':r.coop?'coop':'duel'))return '경기 모드가 변경되었습니다. 새로고침 후 다시 입장하세요.'
 i=b.seat
 if(!Number.isInteger(i)||i<0||i>=r.seats.length||r.seats[i])return '이미 사용 중인 좌석입니다.'
 let name=clean(b.name),team=clean(b.team)
 if(!name||g.names.includes(name))return '중복되지 않는 닉네임을 1~12자로 입력하세요.'
 const size=teamSize(g)
 if(i%size===0&&team){
 if(team===g.n[1-i/size])return '상대와 다른 팀명을 입력하세요.'
 g.n[i/size]=team
 }
 g.names[i]=name;r.seats[i]={token:b.token,seen:now,ready:false,seq:-1}
 }
 if(i<0)return '좌석이 해제되었습니다.'
 let s=r.seats[i];s.seen=now
 if(g.mode==='disconnect'&&connected(r,now))resume(r,now)
 if(op==='leave'&&!live(g)){r.seats[i]=null;g.names[i]='';return}
 if(b.seq>s.seq&&Number.isSafeInteger(b.seq)){
 s.seq=b.seq
 if(op==="ready"&&!live(g)&&b.id===g.id){
 s.ready=!!b.ready
 if(r.auto&&connected(r,now)&&r.seats.every(x=>x.ready))start(r,now)
 }
 if(g.mode==='play'&&Array.isArray(b.keys)&&b.id===g.id){
 for(const k of b.keys.slice(-20))if(Array.isArray(k)&&k.length===3&&[-1,0,1].includes(k[0])&&[-1,0,1].includes(k[1])&&typeof k[2]==='boolean')input(g,i,k)
 }
 }
}
function report(r,admin,b,now){
 return {local:!!r.local,supportsOne:true,g:r.g,seats:r.seats.map(s=>s?{online:onlineAt(s,now),ready:s.ready}:null),me:r.seats.findIndex(s=>s?.token===b.token),time:r.time,auto:r.auto,rank:r.rank,...(admin?{code:r.code}:{})}
}
// One authoritative rink. Only state transitions and periodic recovery points touch storage.
export class Rink {
 constructor(ctx,env){
  this.store=ctx.storage; this.env=env; this.peers=new Map()
  this.saved=0;this.lastPush=0
  ctx.blockConcurrencyWhile(async()=>{
   this.r=await this.store.get('room')||fresh()
   for(const s of this.r.seats)if(s)s.seen=0
   this.r.last=Date.now()
   advance(this.r,Date.now())
   await this.save()
   if(this.r.pending)await this.store.setAlarm(Date.now()+1000)
  })
 }
 save(){
  this.saved=Date.now()
  return this.store.put('room',this.r)
 }
 async alarm(){
  const r=this.r,m=r.pending
  if(!m)return
  await this.store.setAlarm(Date.now()+15000)
  try{
   await this.env.DB.prepare('INSERT OR IGNORE INTO results(id,data) VALUES(?,?)').bind(m.id,JSON.stringify(m)).run()
   delete r.pending;r.g.status=m.status
   await this.save()
   this.broadcast()
  }catch{console.error('D1 result pending')}
 }
 fetch(req){
  if(new URL(req.url).pathname==='/screen')return reply({local:!!this.r.local})

  if(this.peers.size>=40)return new Response('Busy',{status:503})
  const [client,ws]=Object.values(new WebSocketPair())
  ws.accept()
  this.attach(ws)
  if(!this.timer)this.timer=setInterval(()=>this.step(),25)
  return new Response(null,{status:101,webSocket:client})
 }
 attach(ws){
  this.peers.set(ws,{last:Date.now(),count:0,at:Date.now()})
  ws.addEventListener('message',e=>{
   try{this.receive(ws,e.data)}catch{this.drop(ws)}
  })
  for(const event of ['close','error'])ws.addEventListener(event,()=>this.drop(ws))
 }
 drop(ws){
  const p=this.peers.get(ws)
  if(!p)return
  this.peers.delete(ws)
  try{ws.close(1000,'closed')}catch{}
  const s=this.r.seats.find(s=>s&&s.token===p.token)
  if(s&&![...this.peers.values()].some(x=>x.token===s.token)){
   s.seen=0;s.ready=false
   this.step(true)
  }
  if(!this.peers.size){clearInterval(this.timer);this.timer=null}
 }
 send(ws,data){
  try{ws.send(JSON.stringify(data))}catch{this.drop(ws)}
 }
 broadcast(){
  const now=Date.now()
  this.lastPush=now
  for(const [ws,p] of this.peers){
   if(!p.admin&&!p.token)continue
   const d=report(this.r,p.admin,p,now)
   if(!p.admin&&d.me<0)p.token=null
   this.send(ws,d)
  }
 }
 step(force=false){
  const now=Date.now(),r=this.r,prev=r.g.mode
  for(const [ws,p] of this.peers)if(now-p.last>12000)this.drop(ws)
  advance(r,now)
  this.commit(prev,force,now)
 }
 commit(prev,force,now){
  const r=this.r,g=r.g,changed=prev!==g.mode
  if(changed&&g.mode==='end'){
   const status=g.invalid?'무효 처리':r.rank?'순위 등록 완료':'연습 경기 · 순위 제외'
   r.pending={id:g.id,n:g.n,s:g.s,at:now,one:!!g.one,coop:g.coop,rank:r.rank&&!g.invalid,status}
   g.status='결과 저장 중'
   this.store.setAlarm(now+100)
  }
  const moving=['play','count','goal'].includes(g.mode)
  if(force||changed||(moving&&now-this.saved>=5000))this.save()
  if(force||changed||now-this.lastPush>=(moving?50:2000))this.broadcast()
 }
 receive(ws,raw){
  const p=this.peers.get(ws),now=Date.now(),r=this.r
  if(!p)return
  if(now-p.at>=1000){p.at=now;p.count=0}
  if(typeof raw!=='string'||raw.length>2048||++p.count>100)return this.drop(ws)
  const b=JSON.parse(raw)
  const answer=(data,status=200)=>this.send(ws,{...data,rid:b.rid,status})
  if(!this.env.RINK_ADMIN)return answer({error:'서버에 RINK_ADMIN 설정이 필요합니다.'},403)
  const admin=!!this.env.RINK_ADMIN&&b.key===this.env.RINK_ADMIN
  const seated=typeof b.token==='string'&&r.seats.some(s=>s&&s.token===b.token)
  if(!admin&&(!b.token||(!seated&&b.code!==r.code)))return answer({error:b.token?'초대 코드를 확인하세요.':'관리자 키를 확인하세요.'},403)
  if(!admin&&r.local)return answer({error:'로컬 연습 중입니다. 게임 화면을 새로고침하세요.'},409)
  p.last=now
  if(!admin&&!seated&&b.op==='check')return answer({names:r.g.names,n:r.g.n,one:!!r.one,count:r.seats.length,mode:r.g.mode})
  if(!admin&&!seated&&b.op!=='join')return answer({error:'좌석이 해제되었습니다.'},409)
  if(!admin&&!['check','join','ready','key','poll','leave'].includes(b.op))return answer({error:'권한 없음'},403)
  if(!admin&&b.op==="key"&&p.token!==b.token)return
  const prev=r.g.mode
  advance(r,now)
  if(prev!==r.g.mode)this.commit(prev,false,now)
  if(r.pending&&['ready','next','setup','kick'].includes(b.op))return answer({error:'결과 저장 중입니다. D1 연결을 확인하세요.'},409)
  const before=r.g.mode
  const error=act(r,b,admin,now)
  if(error)return answer({error},409)
  p.admin=admin;p.token=admin?null:b.token
  if(b.op!=='key')answer(report(r,admin,p,now))
  this.commit(before,!['poll','key','check'].includes(b.op),now)
 }
}
export default {async fetch(req,env){
 let path=new URL(req.url).pathname.replace(/\/$/,'')||'/'
 try{
 if(req.method==='GET'&&['/','/index.html','/practice','/practice.html'].includes(path)){
 const room=env.RINK.get(env.RINK.idFromName('festival'))
 const {local}=await (await room.fetch('https://internal/screen')).json()
 path=local?'/practice.html':'/index.html'
 }
 if(req.method==='GET'&&Object.hasOwn(assets,path))return new Response(assets[path],{headers:{...headers,'content-type':path.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8'}})
 if(path==='/ws'){
 if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==new URL(req.url).origin)return reply({},403)
 return env.RINK.get(env.RINK.idFromName('festival')).fetch(req)
 }
 if(path==='/api/admin/history'||path==='/api/rankings/ice-rush'){
 const hist=path.includes('admin')
 if(hist&&(!env.RINK_ADMIN||req.headers.get('authorization')!=='Bearer '+env.RINK_ADMIN))return reply({},403)
 const rows=(await env.DB.prepare('SELECT data FROM results ORDER BY id DESC LIMIT 1000').all()).results.map(x=>JSON.parse(x.data))
 if(hist)return reply(rows)
 let list=rows.filter(m=>m.rank).flatMap(m=>m.n.map((teamName,i)=>({matchId:m.id,teamName,color:i?'red':'blue',goals:m.s[i],against:m.s[1-i]}))).sort((a,b)=>b.goals-a.goals||a.against-b.against)
 list.forEach((a,i)=>{let b=list[i-1];a.rank=b&&a.goals===b.goals&&a.against===b.against?b.rank:i+1})
 return reply(list)
 }
 return reply({},404)
 }catch(e){console.error(e.message);return reply({error:'서버 응답을 확인하고 다시 시도하세요.'},500)}
}}
