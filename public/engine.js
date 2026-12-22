const FIELD={width:1536,height:720,centerY:400,goalX:55,goalHalf:108}
const TACKLE_X=82.8, TACKLE_Y=66.09625, OVERLAP_RADIUS=60.5, PICKUP=44
const SKATE=364, OFF_PUCK=SKATE*1.15, MIN_SHOT=520, MAX_SHOT=1560, CHARGE=.8
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function teamSize(g){return g.one?1:2}
function face(g){
 g.p={x:FIELD.width/2,y:FIELD.centerY,u:0,v:0,o:-1}
 // The server snapshot carries the generator state so predicted faceoffs agree.
 if(!Number.isInteger(g.spawnSeed))g.spawnSeed=1
 function draw(lo,hi){
  g.spawnSeed=(Math.imul(1664525,g.spawnSeed)+1013904223)>>>0
  return lo+Math.floor((hi-lo+1)*g.spawnSeed/4294967296)
 }
 const size=teamSize(g),side=draw(0,1)?1:-1
 const spots=[{x:draw(136,245),y:side*draw(0,122)}]
 if(size===2)spots.push({x:draw(356,470),y:-side*draw(32,146)})
 // Opposing teams have equal distances to the puck. Randomize who takes the front.
 g.a=[]
 for(const direction of [1,-1]){
  const order=size===2&&draw(0,1)?[1,0]:size===2?[0,1]:[0]
  for(const j of order){
   const spot=spots[j]
   g.a.push({i:g.a.length,x:g.p.x-direction*spot.x,y:g.p.y+direction*spot.y,
    u:0,v:0,dx:direction,dy:0,cd:0,hit:0,dash:0,lock:0,ban:0,swing:0,c:null,k:[0,0,false]})
  }
 }
}
const AI_LEVELS=[
 {speed:.82,interval:8,tackle:92,shoot:330,charge:.42},
 {speed:1,interval:4,tackle:115,shoot:504,charge:.61},
 {speed:1.08,interval:1,tackle:133,shoot:620,charge:.78}
]
function aiProfile(g){return AI_LEVELS[g.aiLevel]||AI_LEVELS[1]}
function game(t=120,one=false,bots=false){
 let g={one,t,spawnSeed:Math.floor(Math.random()*4294967296),s:[0,0],mode:'count',wait:3,n:['블루 펭귄','레드 폭스'],names:['나','루나','폭스','루비'],id:0}
 if(bots)g.aiLevel=Math.floor(Math.random()*AI_LEVELS.length)
 face(g);return g
}
function power(c){let t=clamp(c/CHARGE,0,1);return t<.25?MIN_SHOT+(.4*MAX_SHOT-MIN_SHOT)*4*t:MAX_SHOT*(.2+.8*t)}
// Opposing keys use the latest press. Releasing it restores the held key.
function moveKeys(keys){
 const right=Math.max(keys.KeyD||0,keys.ArrowRight||0)
 const left=Math.max(keys.KeyA||0,keys.ArrowLeft||0)
 const down=Math.max(keys.KeyS||0,keys.ArrowDown||0)
 const up=Math.max(keys.KeyW||0,keys.ArrowUp||0)
 return [Math.sign(right-left),Math.sign(down-up),!!keys.Space]
}
function validKeys(k){
 return Array.isArray(k)&&k.length===3&&typeof k[2]==='boolean'&&
  Number.isInteger(k[0])&&Math.abs(k[0])<=1&&Number.isInteger(k[1])&&Math.abs(k[1])<=1
}
function input(g,i,k){
 if(g.mode!=='play')return
 let a=g.a[i],p=g.p,prev=a.k[2];a.k=k
 if(!a.hit&&!a.dash&&!a.lock){
 let h=Math.hypot(k[0],k[1])
 if(h){a.dx=k[0]/h;a.dy=k[1]/h}
 if(k[2]&&!prev){
 if(p.o===i)a.c=0
 else if(!a.cd){a.dash=.2;a.cd=1.2;a.swing=.25}
 }
 if(!k[2]&&prev&&a.c!==null&&p.o===i){
 let v=power(a.c)
 // A shot must leave overlapping opponents before they can intercept it.
 p.skip=g.a.filter(b=>(b.i<teamSize(g))!==(i<teamSize(g))&&dist(a,b)<=OVERLAP_RADIUS).map(b=>b.i)
 Object.assign(p,{o:-1,x:a.x+a.dx*32,y:a.y+a.dy*32,u:a.dx*v,v:a.dy*v})
 a.c=null;a.ban=.3;a.swing=.23
 }
 }
}
function ai(g){
 const level=aiProfile(g)
 const frame=g.aiFrame||0
 g.aiFrame=frame+1
 if(frame%level.interval!==0)return
 let p=g.p
 for(let idx=g.coop?2:1;idx<g.a.length;idx++){
 const a=g.a[idx]
 let i=a.i,d=i<teamSize(g)?1:-1,own=p.o===i,ally=p.o>=0&&Math.floor(p.o/teamSize(g))===Math.floor(i/teamSize(g))
 let target=p,press=false
 if(own){
 target={x:FIELD.width/2+d*708,y:FIELD.centerY}
 press=true
 if(Math.abs(a.y-FIELD.centerY)<78&&Math.abs(target.x-a.x)<level.shoot&&a.c>CHARGE*level.charge){input(g,i,[d,0,false]);continue}
 }else if(ally)target={x:clamp(p.x+d*220,180,FIELD.width-180),y:p.y>FIELD.centerY?265:535}
 else if(!g.one&&i%2&&dist(g.a[i-1],p)<dist(a,p)-30)target={x:FIELD.width/2-d*532,y:clamp(p.y,310,490)}
 else press=p.o>=0&&dist(a,p)<level.tackle&&!a.cd
 let x=target.x-a.x,y=target.y-a.y
 input(g,i,[Math.abs(x)>10?Math.sign(x):0,Math.abs(y)>10?Math.sign(y):0,press])
 }
}
function tackle(g,a){
 const size=teamSize(g),blueTeam=a.i<size
 let b
 for(const other of g.a){
  if((other.i<size)===blueTeam||other.hit)continue
  const dx=(a.x-other.x)/TACKLE_X,dy=(a.y-other.y)/TACKLE_Y
  if(dx*dx+dy*dy>1+1e-12)continue
  if(!b)b=other
  if(other.i===g.p.o){b=other;break}
 }
 if(!b)return false
 b.hit=.4;b.u=b.v=b.dash=0;b.c=null
 if(g.p.o===b.i)g.p.o=a.i
 a.dash=a.u=a.v=0
 a.stop=.25
 return true
}
function goal(g,side,y){
 if(g.mode!=='play'||Math.abs(y-FIELD.centerY)>FIELD.goalHalf)return false
 g.s[side]++;g.scored=side;g.wait=2;g.mode='goal'
 return true
}
const countdownKeys=['cd','hit','lock','ban','swing']
const puckDrag=.8**(1/60)
function tick(g,bots=false){
 const dt=1/60,p=g.p
 if(g.mode==='goal'||g.mode==='count'){
 if((g.wait-=dt)<1e-6){if(g.mode==='goal')face(g);g.mode='play'}return
 }
 if(g.mode!=='play')return
 if((g.t-=dt)<1e-6){g.t=0;g.mode='end';return}
 if(bots)ai(g)
 for(let a of g.a){
 for(const key of countdownKeys)a[key]=Math.max(0,a[key]-dt-1e-10)
 if(a.c!==null)a.c=Math.min(CHARGE,a.c+dt)
 let [x,y]=a.k,h=Math.hypot(x,y)
 if(a.dash){
 if(!tackle(g,a)){a.x+=500*a.dx*dt;a.y+=500*a.dy*dt;a.u=a.v=0}
 }else if(a.stop>0){
 a.u=a.v=0
 a.stop=Math.max(0,a.stop-dt-1e-10)
 }else if(!a.hit){
 if(h&&!a.lock){a.dx=x/h;a.dy=y/h}
 let speed=h&&!a.lock?(p.o!==a.i?OFF_PUCK:a.c===null?SKATE:SKATE*.7):0
 const bot=bots&&a.i>=teamSize(g)
 if(bot)speed*=aiProfile(g).speed
 // At 60 Hz, turn faster against momentum while preserving a short glide.
 const reversing=a.u*a.dx+a.v*a.dy<0
 const response=bot ? (speed ? .17 : .072) : (!speed ? .16 : reversing ? .45 : .26)
 a.u+=(speed*a.dx-a.u)*response
 a.v+=(speed*a.dy-a.v)*response
 if(!bot&&!speed&&a.u*a.u+a.v*a.v<25)a.u=a.v=0
 a.x+=a.u*dt;a.y+=a.v*dt
 }
 a.x=clamp(a.x,86,FIELD.width-86);a.y=clamp(a.y,168,642)
 if(a.dash){
 tackle(g,a)
 if(a.dash&&(a.dash-=dt)<1e-6){a.dash=0;a.lock=.25}
 }
 }
 if(p.o>=0){
 let a=g.a[p.o];p.x=a.x+a.dx*31;p.y=a.y+a.dy*31;p.u=p.v=0
 // The carrier stops 31px inside the line, exactly one stick length.
 if(p.x<=FIELD.goalX||p.x>=FIELD.width-FIELD.goalX){
 if(goal(g,p.x<=FIELD.goalX?1:0,p.y))a.c=null
 }
 return
 }
 let old=p.x,oy=p.y
 p.x+=p.u*dt;p.y+=p.v*dt
 p.u*=puckDrag;p.v*=puckDrag
 if(p.y<138||p.y>664){p.y=clamp(p.y,138,664);p.v*=-.65;p.u*=.65}
 if(p.x<=FIELD.goalX||p.x>=FIELD.width-FIELD.goalX){
 let side=p.x<=FIELD.goalX?1:0,line=side?FIELD.goalX:FIELD.width-FIELD.goalX
 let y=oy+(p.y-oy)*clamp((line-old)/(p.x-old||1),0,1)
 if(goal(g,side,y))return
 p.x=line+(side?.01:-.01);p.u*=-.65;p.v*=.65
 }
 if(p.skip)p.skip=p.skip.filter(i=>dist(g.a[i],p)<PICKUP)
 let near=g.a.filter(a=>!p.skip?.includes(a.i)&&!a.hit&&!a.ban&&!a.lock&&dist(a,p)<PICKUP).sort((a,b)=>dist(a,p)-dist(b,p))
 if(near.length)p.o=near[0].i
}
export {moveKeys,validKeys,game,input,tick,power,FIELD,teamSize,clamp,MAX_SHOT}
