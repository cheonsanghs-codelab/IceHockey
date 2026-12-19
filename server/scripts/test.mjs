import app,{Rink} from '../dist/server/index.js'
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
code=(await call(-1,'poll')).code
await call(0,'check',{code:'wrong'},403)
env.RINK={idFromName:x=>x,get:()=>({fetch:url=>arena.fetch(new Request(url))})}
const page=async path=>(await app.fetch(new Request('https://example.test'+path),env)).text()
assert.match(await page('/practice'),/network.js/)
await call(0,'screen',{local:true},409)
await call(-1,'screen',{local:true})
assert.match(await page('/'),/practice.js/)
await call(0,'join',{name:'unavailable'},409)
await call(-1,'screen',{local:false})
assert.match(await page('/index.html'),/network.js/)
console.log('PASS admin screen switch, direct route, lobby access')
await call(-1,'setup',{one:true,coop:true,time:120},409)
await call(-1,'setup',{one:true,time:120,auto:true})
await call(0,'join',{name:'blue',team:'Blue'})
await call(-1,'setup',{one:false,time:120},409)
await call(-1,'screen',{local:true},409)
await call(-1,'start',{},409)
await call(2,'join',{name:'extra'},409)
await call(1,'join',{name:'red',team:'Red'})
await call(0,'ready',{ready:true})
let duel=await call(1,'ready',{ready:true})
assert.deepEqual(duel.g.n,['Blue','Red'])
assert.equal(duel.g.mode,'count')
assert.deepEqual(duel.g.a.map(a=>a.dx),[1,-1])
t+=3100
await call(1,'poll',{keys:[[-1,0,false]],id:duel.g.id})
t+=150
assert((await call(0,'poll')).g.a[1].x<928)
await call(-1,'finish')
await arena.alarm()
await call(-1,'next')
await call(-1,'setup',{coop:true,time:120,auto:true})
await call(0,'join',{name:'one'})
await call(1,'join',{name:'two'})
await call(2,'join',{name:'third',seat:1},409)
await call(0,'ready',{ready:true})
let m=await call(1,'ready',{ready:true})
assert.equal(m.g.mode,'count')
t+=3100
await Promise.all([call(0,'poll',{keys:[[1,0,false]],id:m.g.id}),call(1,'poll',{keys:[[-1,0,false]],id:m.g.id})])
t+=150
m=await call(1,'poll');assert(m.g.a[0].x>608&&m.g.a[1].x<432&&m.g.a[2].x<928)
assert(!m.code);assert(!JSON.stringify(m).includes(tokens[0]))
assert.equal((await call(-1,'pause')).g.mode,'paused')
await call(-1,'resume')
t+=7100;assert.equal((await call(0,'poll')).g.mode,'disconnect')
assert.equal((await call(1,'poll')).g.mode,'count')
await call(-1,'finish')
await arena.alarm()
await call(-1,'next')
let c=(await call(-1,'rotate')).code
await call(0,'check',{},403);code=c
await call(-1,'setup',{coop:false,time:10,auto:false,rank:true})
for(let i=0;i<4;i++)await call(i,'join',{name:'P'+i})
await call(-1,'start')
assert.equal(arena.r.g.a.length,4)
assert.equal(arena.r.g.mode,'count')
const base=writes
for(let i=0;i<80;i++){t+=25;arena.step()}
assert.equal(writes,base)
for(let j=0;j<14;j++){t+=1000;for(let i=0;i<4;i++)m=await call(i,'poll')}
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
assert.equal((await ranking.json()).length,2)
arena=new Rink(ctx,env);await init
assert.equal(arena.r.g.mode,'end')
assert.equal(arena.r.code,code)
console.log('PASS recovery, D1 retry, checkpoints,  1vs1, invite protection, admin, inputs, AI, reconnect, control, 4P, results and ranking')
// Simulate 30 full matches with four independent socket clients and the browser transport.
import vm from 'node:vm'
import fs from 'node:fs'
const source=fs.readFileSync('../public/socket.js','utf8')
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
 const link=vm.runInNewContext(source+'\nrinkLink(push,()=>{})',{WebSocket:Socket,location:{protocol:'https:',host:'test'},setTimeout,clearTimeout,push:d=>{pushes++;if(i>=0)assert.equal(d.me,i)}})
 return (op,extra={})=>{
  const data={op,seq:++seq,id:arena.r.g.id,...(i<0?{key:env.RINK_ADMIN}:{token:tokens[i],seat:i,code}),...extra}
  if(op==='key')return link.input(data)
  return link.call(data).then(d=>{assert(!d.error,d.error);return d})
 }
}
const host=client(-1),players=[0,1,2,3].map(client)
await host('next')
await host('setup',{time:120,auto:true,rank:true,one:false,coop:false})
for(const [i,c] of players.entries())await c('join',{name:'P'+i})
for(let match=0;match<30;match++){
 for(const c of players)await c('ready',{ready:true})
 for(let j=0;j<5100&&arena.r.g.mode!=='end';j++){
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
