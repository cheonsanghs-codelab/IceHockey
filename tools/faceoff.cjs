const assert=require('node:assert/strict')
const {game,tick,FIELD}=require('../public/engine.js')
for(const mode of ['solo','one','coop','duel']){
 const n=['solo','one'].includes(mode)?1:2
 const positions=Array.from({length:n*2},()=>new Set())
 for(let attempt=0;attempt<1000;attempt++){
  const g=game(120,n===1)
  g.solo=mode==='solo';g.coop=mode==='coop'
  function check(){
   assert.equal(g.a.length,2*n)
   assert.equal(g.p.o,-1)
   const distances=g.a.map(({x,y,i},k)=>{
    assert.equal(i,k)
    assert(x>=86&&x<=FIELD.width-86&&y>=168&&y<=642)
    assert(i<n?x<g.p.x:x>g.p.x)
    for(const b of g.a.slice(0,i))assert(Math.hypot(x-b.x,y-b.y)>100)
    positions[i].add(x+','+y)
    const d=Math.hypot(x-g.p.x,y-g.p.y)
    assert(d>130)
    return d
   })
   assert.deepEqual(distances.slice(0,n).sort(),distances.slice(n).sort())
  }
  check()
  g.mode='goal';g.wait=1/60
  const client=JSON.parse(JSON.stringify(g))
  tick(g);tick(client)
  assert.deepEqual(g.a,client.a)
  check()
 }
 assert(positions.every(x=>x.size>1500))
 console.log('PASS',mode,'2000 formations')
}
