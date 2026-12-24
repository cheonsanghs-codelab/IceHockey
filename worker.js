import {validKeys,game,tick,input,teamSize} from './public/engine.js'
import {standings} from './rank.js'

const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
const reply=(v,status=200)=>Response.json(v,{status,headers})
function reset(r){
 const g=r.g=game(r.time,r.one)
 g.skin=r.skin??'classic';g.mode='lobby';g.solo=!!r.solo;g.coop=r.coop;g.n=['블루 펭귄','레드 폭스'];g.names=r.solo?['','폭스 AI']:r.one?['','']:['','',...(r.coop?['폭스 AI','루비 AI']:['',''])]
 r.seats=Array.from({length:r.solo?1:r.coop||r.one?2:4},()=>null)
 r.before=null;r.last=Date.now()
}
function fresh(){
 const r={waiting:[],time:120,one:true,coop:false,rank:false,serial:Date.now(),auto:true}
 reset(r);return r
}
const live=g=>!['lobby','end'].includes(g.mode)
const onlineAt=(s,now)=>!!s&&now-s.seen<6500
function connected(r,now){return r.seats.every(s=>onlineAt(s,now))}
const difficulties=['easy','normal','hard']
function start(r,now){
 const old=r.g,g=r.g=game(r.time,r.one,r.solo||r.coop)
 const fixed=difficulties.indexOf(r.difficulty)
 if((r.solo||r.coop)&&fixed>=0)g.aiLevel=fixed
 Object.assign(g,{skin:r.skin??'classic',solo:!!r.solo,coop:r.coop,n:old.n,names:old.names,id:++r.serial})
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
 for(let i=0;i<n;i++)tick(g,r.coop||r.solo)
 r.last+=n*1000/60
}
const clean=s=>typeof s==='string'&&/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]{1,12}$/.test(s.trim())?s.trim():''
const deviceOK=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)
function findPC(r,id){
 return deviceOK(id)?Number(Object.keys(r.devices||{}).find(k=>r.devices[k]===id))||null:null
}
function isCaptain(r,i){
 const s=r.seats[i],side=Math.floor(i/teamSize(r.g))
 return !!s?.pc&&s.pc===r.captains?.[side]&&r.devices?.[s.pc]===s.device
}
function placePCs(r,now){
 if(!r.pcAuto||r.g.mode!=='lobby')return
 for(let i=0;i<r.seats.length;i++){
  if(r.seats[i]||r.captains?.[1-Math.floor(i/teamSize(r.g))]===i+1)continue
  const j=r.waiting.findIndex(s=>s.pc===i+1&&onlineAt(s,now))
  if(j<0)continue
  const [player]=r.waiting.splice(j,1)
  r.seats[i]=player
  r.g.names[i]=player.name
 }
}
function act(r,b,admin,now){
 let g=r.g
 const {op}=b
 if(admin){
 if(op==='captains'){
  if(g.mode!=='lobby')return '경기 시작 전에 팀장을 지정하세요.'
  const picks=[b.bluePC,b.redPC]
  if(picks[0]&&picks[0]===picks[1])return '두 팀에 같은 PC를 지정할 수 없습니다.'
  for(const [side,pc] of picks.entries()){
   if(pc===0)continue
   if(!Number.isInteger(pc)||pc<1||pc>99||!r.devices?.[pc])return '등록된 PC를 선택하세요.'
   if(side&&(r.coop||r.solo))return 'AI 팀에는 팀장을 지정할 수 없습니다.'
   const seated=r.seats.findIndex(s=>s?.pc===pc)
   if(seated>=0&&Math.floor(seated/teamSize(g))!==side)return '상대 팀에 배정된 PC입니다. 배정을 먼저 취소하세요.'
   if(r.pcAuto&&(pc>r.seats.length||Math.floor((pc-1)/teamSize(g))!==side))return '자동 배정 순서에 맞는 PC를 선택하세요.'
  }
  r.captains=picks
  return
 }
 if(op==='bindPC'){
  if(!deviceOK(b.device)||!Number.isInteger(b.pc)||b.pc<0||b.pc>99)return 'PC 번호와 브라우저 저장 설정을 확인하세요.'
  const old=findPC(r,b.device)
  if([...r.seats,...r.waiting].some(s=>s&&(s.device===b.device||s.pc===b.pc&&b.pc)))return '해당 PC의 참가 신청 또는 배정을 먼저 해제하세요.'
  r.devices??={}
  if(b.pc&&r.devices[b.pc]&&r.devices[b.pc]!==b.device&&b.replace!==true)return '이미 등록된 번호입니다. 다른 PC에서 이전하려면 번호 이전을 선택하세요.'
  if(old!==b.pc&&r.captains)r.captains=r.captains.map(n=>n===old||n===b.pc?0:n)
  if(old)delete r.devices[old]
  if(b.pc)r.devices[b.pc]=b.device
  return
 }
 if(op==='changeTime'){
  if(!live(g)||b.id!==g.id)return '현재 진행 중인 경기를 확인하세요.'
  if(b.kind==='set'){
   if(!Number.isInteger(b.seconds)||b.seconds<1||b.seconds>600)return '남은 시간을 1~600초로 입력하세요.'
   g.t=b.seconds
  }else if(b.kind==='add'&&[-30,-10,10,30].includes(b.seconds)){
   if(b.seconds<0&&g.t+b.seconds<=0)return '남은 시간보다 적게 줄이세요. 즉시 종료하려면 종료 버튼을 사용하세요.'
   g.t=Math.min(600,g.t+b.seconds)
  }else return '시간 조절 값을 확인하세요.'
 }else if(op==='names'){
 const blue=clean(b.blue),red=clean(b.red)
 if(g.mode!=='lobby'||!blue||!red||blue===red)return '대기실에서 서로 다른 팀명을 1~12자로 입력하세요.'
 g.n=[blue,red]
 }else if(op==='assign'){
 const j=r.waiting.findIndex(x=>x.uid===b.uid)
 if(g.mode!=='lobby'||j<0||!Number.isInteger(b.i)||b.i<0||b.i>=r.seats.length||r.seats[b.i])return '대기 명단과 빈자리를 확인하세요.'
 if(r.waiting[j].pc&&r.captains?.[1-Math.floor(b.i/teamSize(g))]===r.waiting[j].pc)return '팀장 PC는 지정된 팀에 배정하세요.'
 if(!onlineAt(r.waiting[j],now))return '접속이 끊긴 참가자입니다.'
 const [player]=r.waiting.splice(j,1)
 r.seats[b.i]=player;g.names[b.i]=player.name
 }else if(op==='remove'){
 r.waiting=r.waiting.filter(x=>x.uid!==b.uid)
 }else if(op==='unassign'&&g.mode==='lobby'&&Number.isInteger(b.i)&&r.seats[b.i]){
 const s=r.seats[b.i];s.ready=false;r.waiting.push(s)
 r.seats[b.i]=null;g.names[b.i]=''
 }else if(op==='setup'){
 if(g.mode!=='lobby'||r.seats.some(Boolean))return '빈 대기실에서 변경할 수 있습니다.'
 if(!Number.isInteger(b.time)||b.time<10||b.time>600)return '경기 시간은 10~600초입니다.'
 if(!['solo','one','coop','duel'].includes(b.variant)||['one','coop','solo'].some(k=>k in b))
  return '경기 모드를 확인할 수 없습니다. 운영실을 강력 새로고침하세요.'
 const difficulty=b.difficulty===undefined?(r.difficulty??'random'):b.difficulty
 if(difficulty!=='random'&&!difficulties.includes(difficulty))return 'AI 난이도를 확인하세요.'
 if(b.skin!==undefined&&!['classic','winter'].includes(b.skin))return '캐릭터를 확인하세요.'
 if(b.pcAuto!==undefined&&typeof b.pcAuto!=='boolean')return '배정 방식을 확인하세요.'
 const prior=r.solo?'solo':r.one?'one':r.coop?'coop':'duel'
 if(prior!==b.variant||!!r.pcAuto!==(b.pcAuto??!!r.pcAuto))r.captains=[0,0]
 r.pcAuto=b.pcAuto??r.pcAuto??false
 r.skin=b.skin??r.skin??'classic'
 r.difficulty=difficulty
 r.solo=b.variant==='solo'
 r.one=r.solo||b.variant==='one'
 r.coop=b.variant==='coop'
 r.time=b.time;r.rank=!r.solo&&!r.coop&&!!b.rank;r.auto=!!b.auto;reset(r);placePCs(r,now)
 }
 else if(op==='next'&&!live(g)){reset(r);placePCs(r,now)}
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
 const w=i<0&&r.waiting.find(x=>x.token===b.token)
 if(op==='captainName'){
  if(i<0||g.mode!=='lobby'||!isCaptain(r,i))return '배정된 팀장만 경기 시작 전에 팀명을 변경할 수 있습니다.'
  const side=Math.floor(i/teamSize(g)),name=clean(b.name)
  if(!name||name===g.n[1-side])return '상대 팀과 다른 이름을 1~12자로 입력하세요. 한글, 영문, 숫자, 공백, _와 -를 사용할 수 있습니다.'
  g.n[side]=name
  return
 }
 if(w){
 if(op==='leave')r.waiting=r.waiting.filter(x=>x!==w)
 else w.seen=now
 return
 }
 if(i<0&&op==='register'){
 if(b.skin!==undefined&&!['winter','classic'].includes(b.skin))return '스킨을 확인하세요.'
 const name=clean(b.name)
 if(!name||g.names.includes(name)||r.waiting.some(x=>x.name===name))return '중복되지 않는 닉네임을 1~12자로 입력하세요.'
 if(typeof b.phone!=='string'||!/^01[016789]\d{7,8}$/.test(b.phone))return '전화번호를 확인하세요.'
 if(r.waiting.length>=30)return '대기 명단이 가득 찼습니다.'
 const device=deviceOK(b.device)?b.device:null
 const pc=findPC(r,device)
 if(device&&[...r.waiting,...r.seats].some(s=>s&&s.device===device))return '이 브라우저에서 이미 참가 중입니다. 기존 탭을 확인하거나 운영자에게 알려 주세요.'
 r.waiting.push({device,pc,uid:crypto.randomUUID(),token:b.token,skin:b.skin,name,phone:b.phone,last4:b.phone.slice(-4),seen:now,ready:false,seq:-1})
 placePCs(r,now)
 return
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
 for(const k of b.keys.slice(-20))if(validKeys(k))input(g,i,k)
 }
 }
}
function report(r,admin,b,now){
 const me=admin?-1:r.seats.findIndex(s=>s&&s.token===b.token)
 if(!admin&&me<0){
 const w=r.waiting.find(x=>x.token===b.token)
 return {me,waiting:!!w,name:w?.name,skin:w?.skin}
 }
 const info=x=>({pc:x.pc??null,uid:x.uid,name:x.name,last4:x.last4,online:onlineAt(x,now)})
 return {variant:r.solo?'solo':r.one?'one':r.coop?'coop':'duel',g:{...r.g,skins:r.g.a.map((_,i)=>r.seats[i]?.skin??r.g.skin??'classic')},me,time:r.time,auto:r.auto,rank:r.rank,
 seats:r.seats.map((s,i)=>s?{captain:isCaptain(r,i),online:onlineAt(s,now),ready:s.ready,...(admin?info(s):{})}:null),
 ...(admin?{captains:r.captains??[0,0],pcs:Object.keys(r.devices||{}).map(Number),pcAuto:!!r.pcAuto,thisPC:findPC(r,b.device),difficulty:r.difficulty??'random',list:r.waiting.map(info)}:{})}
}
// One authoritative rink. Only state transitions and periodic recovery points touch storage.
export class Rink {
 constructor(ctx,env){
  this.store=ctx.storage; this.env=env; this.peers=new Map()
  this.saved=0;this.lastPush=0
  ctx.blockConcurrencyWhile(async()=>{
   this.r=await this.store.get('room')||fresh()
   delete this.r.code;delete this.r.local
   this.r.waiting??=[]
   this.r.waiting=this.r.waiting.filter(x=>Date.now()-x.seen<300000)
   for(const [i,s] of this.r.seats.entries())if(s){s.seen=0;s.name??=this.r.g.names[i];s.uid??=crypto.randomUUID()}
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
  if(this.peers.size>=40)return new Response('Busy',{status:503})
  const [client,ws]=Object.values(new WebSocketPair())
  ws.accept()
  this.attach(ws)
  // Only the private Durable Object binding can request this path.
  if(new URL(req.url).pathname==='/spectate'){
   const peer=this.peers.get(ws)
   peer.view=true
   peer.expiry=Number(req.headers.get('X-View-Until'))||0
   this.view(ws)
  }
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
  const s=[...this.r.seats,...this.r.waiting].find(s=>s&&s.token===p.token)
  if(s&&![...this.peers.values()].some(x=>x.token===s.token)){
   s.seen=Date.now()-7000;s.ready=false
   this.step(true)
  }
  if(!this.peers.size){clearInterval(this.timer);this.timer=null}
 }
 send(ws,data){
  try{ws.send(JSON.stringify(data))}catch{this.drop(ws)}
 }
 view(ws){
  const {n,s,t,one,mode,a,p}=this.r.g
  this.send(ws,{n,s,t,one,mode,a:a.map(({i,x,y})=>({i,x,y})),p:{x:p.x,y:p.y}})
 }
 broadcast(){
  const now=Date.now()
  this.lastPush=now
  for(const [ws,p] of this.peers){
   if(p.view){this.view(ws);continue}
   if(!p.admin&&!p.token)continue
   if(!p.admin&&this.r.waiting.some(x=>x.token===p.token)){
    if(p.waiting)continue
    p.waiting=true
   }else p.waiting=false
   const d=report(this.r,p.admin,p,now)
   if(!p.admin&&d.me<0&&!d.waiting)p.token=null
   this.send(ws,d)
  }
 }
 step(force=false){
  const now=Date.now(),r=this.r,prev=r.g.mode
  for(const [ws,p] of this.peers)if(now-p.last>12000||(p.view&&now>=p.expiry))this.drop(ws)
  if(r.waiting.some(s=>now-s.seen>300000)){
   r.waiting=r.waiting.filter(s=>now-s.seen<=300000);force=true
  }
  advance(r,now)
  this.commit(prev,force,now)
 }
 commit(prev,force,now){
  const r=this.r,g=r.g,changed=prev!==g.mode
  if(changed&&g.mode==='end'){
   const status=g.invalid?'무효 처리':r.rank?'순위 등록 완료':'연습 경기 · 순위 제외'
   // Keep private rosters outside g, which is broadcast to every player.
   const members=[[],[]]
   r.seats.forEach((s,i)=>{
    if(s)members[Math.floor(i/teamSize(g))].push({pc:s.pc??null,name:g.names[i],phone:s.phone||null})
   })
   r.pending={members,aiLevel:g.aiLevel,solo:!!g.solo,id:g.id,n:g.n,s:g.s,at:now,one:!!g.one,coop:g.coop,rank:r.rank&&!g.invalid,status}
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
  if(p.view){
   if(raw==='ping')p.last=now
   else this.drop(ws)
   return
  }
  const b=JSON.parse(raw)
  const answer=(data,status=200)=>this.send(ws,{...data,rid:b.rid,status})
  if(!this.env.RINK_ADMIN)return answer({error:'서버에 RINK_ADMIN 설정이 필요합니다.'},403)
  const admin=!!this.env.RINK_ADMIN&&b.key===this.env.RINK_ADMIN
  const seated=typeof b.token==='string'&&r.seats.some(s=>s&&s.token===b.token)
  if(!admin&&!b.token)return answer({error:'관리자 키를 확인하세요.'},403)
  if(!admin&&!['register','ready','key','poll','leave','captainName'].includes(b.op))return answer({error:'권한 없음'},403)
  p.last=now
  if(!admin&&!seated&&b.op!=='register'&&!r.waiting.some(s=>s.token===b.token))return answer({error:'등록이 해제되었습니다.'},409)
  if(!admin&&b.op==="key"&&p.token!==b.token)return
  const prev=r.g.mode
  advance(r,now)
  if(prev!==r.g.mode)this.commit(prev,false,now)
  if(r.pending&&['ready','next','setup','kick'].includes(b.op))return answer({error:'결과 저장 중입니다. D1 연결을 확인하세요.'},409)
  const before=r.g.mode
  const error=act(r,b,admin,now)
  if(error)return answer({error},409)
  if(admin&&deviceOK(b.device))p.device=b.device
  p.admin=admin;p.token=admin?null:b.token
  if(b.op!=='key')answer(report(r,admin,p,now))
  this.commit(before,!['poll','key'].includes(b.op),now)
 }
}
export default {async fetch(req,env){
 let path=new URL(req.url).pathname.replace(/\/$/,'')||'/'
 try{
 const url=new URL(req.url)
 if(['/admin','/admin.html','/admin/index.html'].includes(url.pathname)){
  url.pathname='/admin/'
  return Response.redirect(url.href,302)
 }
 if(path==='/ws'){
 if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==new URL(req.url).origin)return reply({},403)
 return env.RINK.get(env.RINK.idFromName('festival')).fetch(req)
 }
 if(path==='/api/admin/history'||path==='/api/rankings/icehockey'||path==='/api/rankings/ice-rush'){
 const hist=path.includes('admin')
 if(hist&&(!env.RINK_ADMIN||req.headers.get('authorization')!=='Bearer '+env.RINK_ADMIN))return reply({},403)
 if(hist&&req.method==='DELETE'){
  const body=await req.json().catch(()=>null)
  const valid=n=>Number.isSafeInteger(n)&&n>0
  let stmt
  if(body?.scope==='one'&&valid(body.id)){
   stmt=env.DB.prepare('DELETE FROM results WHERE id=?').bind(body.id)
  }else if(body?.scope==='all'&&body.confirm==='전체 초기화'&&valid(body.total)&&valid(body.latest)){
   // Refuse a stale confirmation if another operator or game changed the history.
   stmt=env.DB.prepare('DELETE FROM results WHERE (SELECT COUNT(*) FROM results)=? AND (SELECT MAX(id) FROM results)=?').bind(body.total,body.latest)
  }else return reply({error:'삭제 요청을 확인하세요.'},400)
  const deleted=(await stmt.run()).meta.changes
  if(!deleted)return reply({error:'경기 기록이 변경되었습니다. 목록을 확인하고 다시 시도하세요.'},409)
  return reply({deleted})
 }
 if(req.method!=='GET')return reply({},405)
 if(hist&&new URL(req.url).searchParams.has('summary')){
  return reply(await env.DB.prepare('SELECT COUNT(*) AS total, MAX(id) AS latest FROM results').first())
 }
 const rows=(await env.DB.prepare('SELECT data FROM results ORDER BY id DESC LIMIT 1000').all()).results.map(x=>JSON.parse(x.data))
 if(hist)return reply(rows)
 return reply(standings(rows))
 }
 if(path.startsWith('/api/')||!['GET','HEAD'].includes(req.method))return reply({},404)
 return env.ASSETS.fetch(req)
 }catch(e){console.error(e.message);return reply({error:'서버 응답을 확인하고 다시 시도하세요.'},500)}
}}
