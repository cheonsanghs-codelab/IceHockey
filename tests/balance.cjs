const assert=require('node:assert/strict')
const {game,input,tick,power}=require('../public/engine.js')
function hit(x,y){
 const g=game(120,true)
 g.mode='play'
 Object.assign(g.a[0],{x:600,y:400,dx:-1,dy:0,dash:.2})
 Object.assign(g.a[1],{x:600+x,y:400+y})
 g.p.o=1
 tick(g)
 return g.p.o===0
}
assert(hit(82.8,0));assert(!hit(82.81,0))
assert(hit(0,66.09625));assert(!hit(0,66.10625))
assert(hit(69,23));assert(!hit(69,46))
assert.equal(power(0),520);assert.equal(power(.2),624);assert.equal(power(.8),1560)
for(let i=1;i<=800;i++)assert(power(i/1000)>=power((i-1)/1000))
const g=game(120,true)
g.mode='play';g.p.o=0
input(g,0,[1,0,true]);input(g,0,[1,0,false])
assert.equal(g.p.u,520)
console.log('PASS tackle ellipse and pass speed')
for(const bots of [false,true]){
 for(const owner of [-1,0,1]){
  const match=game(120,true)
  Object.assign(match,{mode:'play',solo:bots,aiLevel:1,aiFrame:1})
  match.p.o=owner
  for(const a of match.a)a.k=[1,0,false]
  tick(match,bots)
  for(const a of match.a)assert(Math.abs(a.u/(bots&&a.i===1?.17:.26)-(owner===a.i?364:418.6))<1e-6)
 }
}
console.log('PASS off-puck speed for humans and AI')
for(const distance of [60,88]){
 const match=game(120,true)
 match.mode='play'
 const [a,b]=match.a
 Object.assign(a,{x:500,y:400,u:200,v:80})
 Object.assign(b,{x:500+distance,y:400})
 match.p.o=1
 input(match,0,[1,0,true])
 tick(match)
 assert.equal(match.p.o,0)
 const {x,y}=a
 input(match,0,[1,1,false])
 for(let i=0;i<15;i++){
  tick(match)
  assert.deepEqual([a.u,a.v,a.x,a.y],[0,0,x,y])
 }
 tick(match)
 assert(a.u>0&&a.v>0)
}
console.log('PASS tackle stop and held-key recovery')
