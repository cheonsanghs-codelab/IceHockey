const assert=require('node:assert/strict')
const {game,tick}=require('../public/engine.js')
for(const one of [true,false]){
 const counts=[0,0,0]
 for(let i=0;i<3000;i++){
  const g=game(120,one,true)
  counts[g.aiLevel]++
  const initial=g.aiLevel
  g.mode='goal';g.wait=1/60;tick(g,true)
  assert.equal(g.aiLevel,initial)
 }
 assert(counts.every(v=>v>0))
 console.log(one?'solo':'coop',counts)
 const base=game(120,one,true)
 base.mode='play';base.solo=one;base.coop=!one
 const idx=one?1:2
 const moves=[0,1,2].map(aiLevel=>{
  const g=structuredClone(base);g.aiLevel=aiLevel
  g.a[idx].x=1000;g.a[idx].y=400
  g.a[0].k=[1,0,false]
  const peer=JSON.parse(JSON.stringify(g))
  for(let j=0;j<12;j++){tick(g,true);tick(peer,true)}
  assert.deepEqual(g,peer)
  return [g.a[0].x,g.a[idx].x]
 })
 assert(moves.every(m=>m[0]===moves[0][0]))
 assert(moves[0][1]>moves[1][1]&&moves[1][1]>moves[2][1])
 assert.equal(game(120,one,false).aiLevel,undefined)
}
