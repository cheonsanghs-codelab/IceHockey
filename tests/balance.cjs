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
assert(hit(72,0));assert(!hit(72.01,0))
assert(hit(0,57.475));assert(!hit(0,57.48))
assert(hit(60,20));assert(!hit(60,40))
assert.equal(power(0),520);assert.equal(power(.2),624);assert.equal(power(.8),1560)
for(let i=1;i<=800;i++)assert(power(i/1000)>=power((i-1)/1000))
const g=game(120,true)
g.mode='play';g.p.o=0
input(g,0,[1,0,true]);input(g,0,[1,0,false])
assert.equal(g.p.u,520)
console.log('PASS tackle ellipse and pass speed')
