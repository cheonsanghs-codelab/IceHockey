const {game,moveKeys,validKeys,input,tick}=require('../public/engine.js')
const assert=require('node:assert/strict')
for(const dirs of [['KeyD','KeyS','KeyA','KeyW'],['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']]){
 for(let n=0;n<8;n++){
  const keys={[dirs[n>>1]]:1}
  if(n%2)keys[dirs[((n>>1)+1)%4]]=2
  const k=moveKeys(keys)
  assert(validKeys(k))
  assert.deepEqual(moveKeys({...keys,ShiftLeft:3}),k)
  const g=game(120,true);g.mode='play'
  const p=g.a[0];p.x=600;p.y=400
  input(g,0,k);tick(g)
  function verify(x,y,speed){
   assert(Math.abs(x-speed*Math.cos(n*Math.PI/4))<1e-8)
   assert(Math.abs(y-speed*Math.sin(n*Math.PI/4))<1e-8)
  }
  verify(p.u,p.v,418.6*.26)
  g.p.o=0
  input(g,0,moveKeys({...keys,Space:4}));input(g,0,k)
  verify(g.p.u,g.p.v,520)
  input(g,0,moveKeys({...keys,Space:5}))
  assert(p.dash>0);verify(p.dx,p.dy,1)
 }
}
assert.deepEqual(moveKeys({KeyD:1,ArrowLeft:2}),[-1,0,false])
assert.deepEqual(moveKeys({KeyD:1,ArrowLeft:2,ArrowRight:3}),[1,0,false])
for(const k of [[1,Math.SQRT2-1,false],[2,1,false],['1',1,false],[1,1,1]])assert(!validKeys(k))
for(const x of [-1,0]){
 const g=game(120,true);g.mode='play'
 const a=g.a[0]; Object.assign(a,{x:400,y:400,u:418.6,v:0})
 input(g,0,[x,0,false])
 for(let i=0;i<(x?2:30);i++)tick(g)
 if(x)assert(a.u<0)
 else {assert.equal(a.u,0);assert(a.x-400<37)}
}
console.log('PASS 8 directions, shot, tackle, reversal and braking')
