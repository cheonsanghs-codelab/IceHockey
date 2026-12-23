import app,{Rink} from '../worker.js'
import {env} from './local.mjs'
import assert from 'node:assert/strict'
const tokens=Array.from({length:5},()=>crypto.randomUUID())
let t=Date.now(),code,seq=0
Date.now=()=>t
let snapshot,init,writes=0
const ctx={blockConcurrencyWhile(fn){init=fn()},storage:{get:()=>snapshot,put(k,v){snapshot=structuredClone(v);writes++},setAlarm(){}}}
let arena=new Rink(ctx,env)
await init
const sockets=new Map()
async function call(i,op,params={},status=200){
 let ws=sockets.get(i)
 if(!ws){
  ws={addEventListener(){},close(){},send(raw){const d=JSON.parse(raw);if(d.rid)this.result=d}}
  arena.attach(ws);sockets.set(i,ws)
 }
 const data={op,id:arena.r.g.id,seq:++seq,rid:seq,...(i<0?{key:env.RINK_ADMIN}:{token:tokens[i],seat:i,code}),...params}
 ws.result=null
 arena.receive(ws,JSON.stringify(data))
 const x=ws.result;assert.equal(x.status,status,JSON.stringify(x).slice(0,110));return x
}
await call(-1,'poll',{key:'wrong'},403)
const devices=tokens.map(()=>crypto.randomUUID())
await call(0,'bindPC',{device:devices[0],pc:1},403)
for(let i=0;i<4;i++){
 const r=await call(-1,'bindPC',{device:devices[i],pc:i+1})
 assert.equal(r.thisPC,i+1)
}
await call(-1,'bindPC',{device:devices[4],pc:1},409)
assert.equal(snapshot.devices[1],devices[0])
await call(-1,'setup',{variant:'duel',time:120,pcAuto:true})
for(const i of [3,0,2,1]){
 const d=await call(i,'register',{device:devices[i],name:'PC'+i,phone:'01000000000'})
 assert.equal(d.me,i)
 assert(!JSON.stringify(d).includes(devices[i]))
 assert(!('pc' in d.seats[i]))
}
await call(1,'captains',{bluePC:1,redPC:3},403)
await call(-1,'captains',{bluePC:1,redPC:1},409)
await call(-1,'captains',{bluePC:3,redPC:1},409)
await call(-1,'captains',{bluePC:1,redPC:3})
assert.deepEqual(snapshot.captains,[1,3])
const roster=await call(0,'poll')
assert.deepEqual(roster.seats.map(s=>s.captain),[true,false,true,false])
assert(!roster.pcs&&!roster.captains)
await call(1,'captainName',{name:'거절'},409)
await call(0,'captainName',{name:'<bad>'},409)
await call(0,'captainName',{name:'얼음',side:1})
await call(2,'captainName',{name:'얼음'},409)
await call(2,'captainName',{name:'불꽃'})
assert.deepEqual((await call(3,'poll')).g.n,['얼음','불꽃'])
await call(-1,'captains',{bluePC:2,redPC:4})
await call(0,'captainName',{name:'거절'},409)
await call(1,'captainName',{name:'새팀'})
await call(4,'register',{device:devices[1],name:'Dup',phone:'01000000000'},409)
await call(-1,'bindPC',{device:devices[4],pc:1,replace:true},409)
assert.deepEqual((await call(-1,'poll')).seats.map(s=>s.pc),[1,2,3,4])
await call(-1,'next')
await call(-1,'bindPC',{device:devices[4],pc:1,replace:true})
await call(-1,'bindPC',{device:devices[4],pc:0})
await call(-1,'bindPC',{device:devices[0],pc:1})
await call(-1,'setup',{variant:'one',time:120,pcAuto:false})
console.log('PASS PC binding, privacy, automatic seating, duplicate block and reassignment')
async function assign(i,name){
 const w=await call(i,'register',{device:devices[i],name,phone:'0100000000'+i,seat:3,skin:i===0?'winter':'classic'})
 assert(w.waiting&&!w.g&&!w.list)
 const {uid}= (await call(-1,'poll')).list.find(x=>x.name===name)
 await call(i,'assign',{uid,i},403)
 await call(-1,'assign',{uid,i})
 const d=await call(i,'poll')
 assert.equal(d.me,i)
 assert(!JSON.stringify(d).includes('0100000000'))
 assert(!d.list&&!JSON.stringify(d).includes('last4'))
 return uid
}
assert.equal((await app.fetch(new Request('https://example.test/practice'),env)).status,404)
await call(0,'join',{seat:0},403)
await call(0,'register',{name:'test',phone:'bad'},409)
await call(0,'register',{name:'test',phone:'01000000000',skin:'bad'},409)
await call(-1,'setup',{one:true,variant:"coop",time:120},409)
await call(-1,'setup',{variant:"one",time:120,auto:true})
const uid=await assign(0,'blue')
await call(-1,'unassign',{i:0})
assert((await call(0,'poll')).waiting)
await call(-1,'assign',{i:0,uid})
await call(1,'register',{name:'blue',phone:'01000009999'},409)
await call(-1,'setup',{one:false,time:120},409)
await call(-1,'screen',{local:true},409)
await call(-1,'start',{},409)
await call(2,'join',{name:'extra'},403)
await assign(1,'red')
await call(-1,'captains',{bluePC:1,redPC:2})
await call(-1,'names',{blue:'Blue',red:'Red'})
await call(0,'ready',{ready:true})
let duel=await call(1,'ready',{ready:true})
assert.deepEqual(duel.g.skins,['winter','classic'])
await call(0,'captainName',{name:'경기중'},409)
console.log('PASS team captain assignment, own side, privacy, transfer and lock')
assert.deepEqual(duel.g.n,['Blue','Red'])
assert.equal(duel.g.mode,'count')
assert((await call(4,'register',{name:'waiting',phone:'01000000004'})).waiting)
await call(-1,'assign',{uid:(await call(-1,'poll')).list[0].uid,i:1},409)
await call(4,'leave')
assert.deepEqual(duel.g.a.map(a=>a.dx),[1,-1])
t+=3100
await call(1,'poll',{keys:[[-1,0,false]],id:duel.g.id})
t+=150
assert((await call(0,'poll')).g.a[1].x<duel.g.a[1].x)
const adjust=(seconds,kind='add',status=200)=>call(-1,'changeTime',{kind,seconds},status)
await call(0,'changeTime',{kind:'set',seconds:9},403)
await call(-1,'changeTime',{id:-1,kind:'set',seconds:9},409)
for(const bad of [0,-1,1.2,601,'10'])await adjust(bad,'set',409)
assert.equal((await adjust(90,'set')).g.t,90)
assert.equal((await adjust(30)).g.t,120)
assert.equal((await call(0,'poll')).g.t,120)
await call(-1,'pause')
await adjust(-10)
t+=500
const frozen=await call(1,'poll')
assert.equal(frozen.g.mode,'paused')
assert.equal(frozen.g.t,110)
assert.equal(frozen.time,120)
await adjust(1,'set')
await adjust(-10,'add',409)
await adjust(599,'set')
assert.equal((await adjust(10)).g.t,600)
await adjust(120,'set')
await call(-1,'resume')
await call(-1,'finish')
await adjust(10,'add',409)
console.log('PASS live clock controls and permissions')
await arena.alarm()
await call(-1,'next')
await call(-1,'setup',{variant:"coop",time:120,auto:true})
await assign(0,'one')
await assign(1,'two')
await call(0,'ready',{ready:true})
let m=await call(1,'ready',{ready:true})
assert.equal(m.g.mode,'count')
const initial=m.g.a
t+=3100
await Promise.all([call(0,'poll',{keys:[[1,0,false]],id:m.g.id}),call(1,'poll',{keys:[[-1,0,false]],id:m.g.id})])
t+=150
m=await call(1,'poll');assert(m.g.a[0].x>initial[0].x&&m.g.a[1].x<initial[1].x&&m.g.a[2].x<initial[2].x)
assert(!m.code);assert(!JSON.stringify(m).includes(tokens[0]))
assert.equal((await call(-1,'pause')).g.mode,'paused')
await call(-1,'resume')
t+=7100;assert.equal((await call(0,'poll')).g.mode,'disconnect')
assert.equal((await call(1,'poll')).g.mode,'count')
await call(-1,'finish')
await arena.alarm()
await call(-1,'next')
await call(-1,'setup',{variant:"duel",time:10,auto:false,rank:true})
for(let i=0;i<4;i++)await assign(i,'P'+i)
await call(-1,'start')
assert.equal(arena.r.g.a.length,4)
assert.equal(arena.r.g.mode,'count')
const base=writes
for(let i=0;i<80;i++){t+=25;arena.step()}
assert.equal(writes,base)
for(let j=0;j<60&&arena.r.g.mode!=='end';j++){t+=1000;for(let i=0;i<4;i++)m=await call(i,'poll')}
assert.equal(m.g.mode,'end')
const db=env.DB
env.DB={prepare(){throw Error('simulated outage')}}
await arena.alarm()
assert(arena.r.pending)
await call(-1,'next',{},409)
env.DB=db
await arena.alarm()
await arena.alarm()
assert(!arena.r.pending)
const ranking=await app.fetch(new Request('https://example.test/api/rankings/ice-rush'),env)
const ranks=await ranking.json()
assert.equal(ranks.length,2)
assert.deepEqual(await (await app.fetch(new Request('https://example.test/api/rankings/icehockey'),env)).json(),ranks)
assert(!JSON.stringify(ranks).includes('0100000000'))
const historyRequest=key=>app.fetch(new Request('https://example.test/api/admin/history',{headers:{authorization:'Bearer '+key}}),env)
assert.equal((await historyRequest('wrong')).status,403)
const games=await (await historyRequest(env.RINK_ADMIN)).json()
assert.deepEqual(games[0].members.flat().map(m=>m.pc),[1,2,3,4])
assert(!JSON.stringify(games).includes(devices[0]))
assert.deepEqual(games[0].members.map(team=>team.map(m=>m.name)),[['P0','P1'],['P2','P3']])
assert.deepEqual(games[0].members.flat().map(x=>x.phone),[0,1,2,3].map(i=>'0100000000'+i))
assert.equal(games[1].members[1].length,0)
assert([0,1,2].includes(games[1].aiLevel))
assert.equal(games[0].aiLevel,undefined)
assert.deepEqual(games[2].members.map(t=>t[0].name),['blue','red'])
console.log('PASS private roster, authentication, public rankings')
arena=new Rink(ctx,env);await init
assert.equal(arena.r.g.mode,'end')
assert(!arena.r.code)
console.log('PASS recovery, D1 retry, checkpoints,  1vs1, assignment permissions, admin, inputs, AI, reconnect, control, 4P, results and ranking')
// Simulate 30 full matches with four independent socket clients and the browser transport.
import vm from 'node:vm'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../public/socket.js',import.meta.url),'utf8')
let pushes=0,dbWrites=0
env.DB={prepare(sql){if(sql.startsWith('INSERT'))dbWrites++;return db.prepare(sql)}}
const baseWrites=writes
const initialRows=db.prepare('SELECT COUNT(*) AS n FROM results').first().n
function client(i){
 class Socket {
  constructor(){
   this.readyState=1;this.bufferedAmount=0
   this.peer={addEventListener(){},close(){},send:raw=>queueMicrotask(()=>this.onmessage({data:raw}))}
   arena.attach(this.peer)
  }
  send(raw){arena.receive(this.peer,raw)}
  close(){arena.drop(this.peer);this.onclose()}
 }
 const link=vm.runInNewContext(source+'\nrinkLink(push,()=>{})',{WebSocket:Socket,location:{protocol:'https:',host:'test'},setTimeout,clearTimeout,push:d=>{pushes++;if(i>=0&&!d.waiting)assert.equal(d.me,i)}})
 return (op,extra={})=>{
  const data={op,seq:++seq,id:arena.r.g.id,...(i<0?{key:env.RINK_ADMIN}:{token:tokens[i],seat:i,code}),...extra}
  if(op==='key')return link.input(data)
  return link.call(data).then(d=>{assert(!d.error,d.error);return d})
 }
}
const host=client(-1),players=[0,1,2,3].map(client)
await host('next')
await host('setup',{time:120,auto:true,rank:true,variant:"duel"})
for(const [i,c] of players.entries()){
 await c('register',{name:'P'+i,phone:'0100000000'+i})
 await host('assign',{uid:(await host('poll')).list[0].uid,i})
}
for(let match=0;match<30;match++){
 for(const c of players)await c('ready',{ready:true})
 for(let j=0;j<12000&&arena.r.g.mode!=='end';j++){
  t+=25
  if(j%80===0)await Promise.all([host('poll'),...players.map(c=>c('poll'))])
  if(j%20===0)players.forEach((c,i)=>c('key',{keys:[[(i%2?1:-1)*(j%40?1:-1),0,j%60===0]]}))
  arena.step()
 }
 assert.equal(arena.r.g.mode,'end')
 await arena.alarm()
}
assert.equal(dbWrites,30)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM results').first().n,initialRows+30)
console.log('PASS 30 matches',{dbWrites,roomWrites:writes-baseWrites,pushes})
// Exercise destructive operations only against the in-memory test database.
const historyURL='https://example.test/api/admin/history'
const auth={authorization:'Bearer '+env.RINK_ADMIN}
async function remove(body,status,headers=auth,url=historyURL){
 const res=await app.fetch(new Request(url,{method:'DELETE',headers,body:JSON.stringify(body)}),env)
 assert.equal(res.status,status)
 return res.json()
}
const summary=async()=> (await app.fetch(new Request(historyURL+'?summary',{headers:auth}),env)).json()
const rankingList=async()=> (await app.fetch(new Request('https://example.test/api/rankings/ice-rush'),env)).json()
const before=await summary(),one={scope:'one',id:before.latest}
const all={scope:'all',...before,confirm:'전체 초기화'}
await remove(one,403,{})
await remove(all,403,{authorization:'Bearer wrong'})
await remove(all,405,{},'https://example.test/api/rankings/ice-rush')
await remove({scope:'all'},400)
await remove({...one,id:'1 OR 1=1'},400)
assert.deepEqual(await summary(),before)
assert((await rankingList()).some(r=>r.matchId===one.id))
assert.equal((await remove(one,200)).deleted,1)
await remove(one,409)
await remove(all,409)
assert(!(await rankingList()).some(r=>r.matchId===one.id))
assert.equal((await summary()).total,before.total-1)
for(let i=1;i<=1010;i++)db.prepare('INSERT INTO results(id,data) VALUES(?,?)').bind(i,'{}').run()
const state=JSON.stringify(arena.r)
const current=await summary()
assert(current.total>1000)
assert.equal((await remove({...all,...current},200)).deleted,current.total)
assert.deepEqual(await rankingList(),[])
assert.deepEqual(await (await historyRequest(env.RINK_ADMIN)).json(),[])
assert.equal(JSON.stringify(arena.r),state)
console.log('PASS delete one, reset all including >1000 rows, auth, stale guard, rankings, room preserved')
await host('next')
for(const difficulty of ['random','easy','normal','hard']){
 const config=await host('setup',{variant:'coop',difficulty,time:120,auto:false})
 assert.equal(config.difficulty,difficulty)
}
const selected=await host('setup',{variant:'solo',skin:'winter',difficulty:'hard',time:10,auto:true,rank:true})
assert.equal(selected.variant,'solo')
for(const bad of [{variant:"solo",difficulty:"invalid"},{},{one:false,coop:false},{variant:'unknown'},{variant:'solo',coop:false}]){
 const sock={addEventListener(){},send(data){this.result=JSON.parse(data)}}
 arena.attach(sock)
 arena.receive(sock,JSON.stringify({op:'setup',time:120,key:env.RINK_ADMIN,...bad}))
 assert.equal(sock.result.status,409)
 assert.equal((await host('poll')).variant,'solo')
}
const restored=new Rink(ctx,env);await init
assert.equal(restored.r.difficulty,'hard')
assert(restored.r.g.solo&&restored.r.seats.length===1&&restored.r.g.a.length===2)
console.log('PASS solo persistence and invalid mode rejection')
await players[0]('register',{name:'Solo',phone:'01000000000'})
const soloLobby=await host('poll')
assert.equal(soloLobby.seats.length,1)
assert.equal(soloLobby.rank,false)
assert.equal(soloLobby.g.names[1],'폭스 AI')
await host('assign',{uid:soloLobby.list[0].uid,i:0})
const solo=await players[0]('ready',{ready:true})
assert.equal(solo.g.mode,'count')
assert.equal(solo.g.a.length,2)
assert.equal(solo.g.skin,'winter')
assert.equal(solo.g.aiLevel,2)
assert(solo.g.solo)
t+=3200
const moving=await players[0]('poll')
assert(moving.g.a[1].x<solo.g.a[1].x)
assert.equal(moving.g.a[0].x,solo.g.a[0].x)
for(let j=0;j<60&&arena.r.g.mode!=='end';j++){t+=1000;await players[0]('poll')}
assert.equal(arena.r.g.mode,'end')
await arena.alarm()
const savedSolo=(await (await historyRequest(env.RINK_ADMIN)).json())[0]
assert(savedSolo.s[1]>0)
assert(savedSolo.solo)
assert.equal(savedSolo.aiLevel,solo.g.aiLevel)
assert.equal(savedSolo.members[0][0].name,'Solo')
assert.deepEqual(savedSolo.members[1],[])
assert.deepEqual(await rankingList(),[])
const rematchAI=await players[0]('ready',{ready:true})
assert.equal(rematchAI.g.mode,'count')
assert.equal(rematchAI.g.skin,'winter')
assert.equal(rematchAI.g.aiLevel,2)
await host('void');await arena.alarm();await host('next')
await host('setup',{variant:"one",time:120,auto:false,rank:true})
const multi=await host('poll')
assert(!multi.g.solo&&multi.rank&&multi.seats.length===2)
console.log('PASS solo AI, automatic start, rematch, history, rank exclusion and switch back')
