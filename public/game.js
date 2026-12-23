import {moveKeys,game,input,tick,power,FIELD,teamSize,clamp,MAX_SHOT} from './engine.js'

// Canvas rendering, controls and help
const $=id=>document.getElementById(id),navy='#10234b',white='#ffffff',yellow='#ffe34e',blue='#1364e6',red='#ef394c'
let ctx=$('ice').getContext('2d')
let testing=false,testNumber=0
let g=game(),me=0,home=true,online=false,cam=(FIELD.width-1280)/2,keys={},lost=false
const controls=$('controls')

$('guide').onclick=()=>{
 keys={}
 if(!home&&g.mode==='play')sendKeys()
 controls.showModal()
}
controls.onclose=()=>{


 $('guide').blur()
}
controls.onclick=e=>{
 if(e.target!==controls)return
 const r=controls.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)controls.close()
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function txt(s,x,y,n,c=white,max=1200){ctx.fillStyle=c;ctx.textAlign='center';ctx.font='900 '+n+'px system-ui,sans-serif';ctx.fillText(s,x,y,max)}
function oval(x,y,w,h,c,stroke=0){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fillStyle=ctx.strokeStyle=c;ctx.lineWidth=stroke;if(stroke)ctx.stroke();else ctx.fill()}
let seed=12
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
// Snowy pine lit from the right: each row has a shaded side, a base tone and a lit edge.
const pineTones=[['#d3e9f9','#fcffff','#ffffff'],['#6fbfe9','#9ae2ff','#c6f1ff'],['#2a6c9f','#3887ba','#58a6d4'],['#123c68','#195185','#27689f']]
function pine(x,y,s){
 rect(x-s,y-5*s,2*s,5*s,'#203767');rect(x+s*.2,y-5*s,s*.8,5*s,'#2e4d86');rect(x-s,y-5*s,s*.5,5*s,'#162a52')
 for(let j=0;j<3;j++){
 const rows=5+j
 for(let i=0;i<rows;i++){
 let w=(i+1)*s,yy=y-(14-3*j-i)*s,[dark,mid,lite]=pineTones[i<2?0:i<4?1:i===4?2:3]
 rect(x-w,yy,w*2,s,mid)
 rect(x-w,yy,Math.ceil(w*.62),s,dark)
 rect(x+w-Math.ceil(w*.3),yy,Math.ceil(w*.3),s,lite)
 // Snow clumps on the dark boughs and blue hollows in the snow.
 if(i>=4)for(let k=(i+j)%2;k<i;k+=3)rect(x-w+(2*k+1)*s,yy,s,Math.max(1,s*.5),k*2>i?'#c6f1ff':'#6fbfe9')
 else if(i===1||i===3)rect(x-w+s*.6,yy+s*.5,s,Math.max(1,s*.5),i===1?'#b7dbf5':'#58a8d8')
 // The tier above throws a shadow on the first snowy row below it.
 if(j&&i===0)rect(x-w,yy,w*2,Math.max(1,s*.4),'#5aa9dc66')
 }
 // Ragged lower edge of the tier.
 const w=rows*s,yy=y-(14-3*j-rows)*s
 for(let k=0;k<rows;k++)if((k+j)%2===0){rect(x-w+2*k*s,yy,s,Math.max(1,s*.7),k<rows*.62?'#123c68':'#195185')}
 }
}
// Sky is drawn in three passes: the gradient, the moving aurora, then stars, moon, mountains and trees.
function skyBack(h){
 let grad=ctx.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#0e1a4d');grad.addColorStop(.3,'#17357f');grad.addColorStop(.62,'#2a74c6');grad.addColorStop(.86,'#74c9f2');grad.addColorStop(1,'#b4fbff')
 rect(0,0,1280,h,grad)
}
let auroraStrip
function aurora(now,h){
 // One vertical colour ramp (violet top, cyan middle, green foot) stretched into waving rays.
 if(!auroraStrip)auroraStrip=layer(1,64,()=>{
  const ramp=ctx.createLinearGradient(0,0,0,64)
  ramp.addColorStop(0,'rgba(150,90,255,0)');ramp.addColorStop(.22,'rgba(150,110,255,.5)');ramp.addColorStop(.5,'rgba(70,225,255,.72)')
  ramp.addColorStop(.8,'rgba(74,255,190,.95)');ramp.addColorStop(.93,'rgba(170,255,220,.6)');ramp.addColorStop(1,'rgba(74,255,190,0)')
  rect(0,0,1,64,ramp)
 })
 const t=calm?0:now/1000
 ctx.imageSmoothingEnabled=true
 for(let c=0;c<3;c++)for(let x=0;x<1280;x+=6){
  const foot=h*(.3+.1*c)+h*.13*Math.sin(x/132+t*.33+c*2.1)+h*.05*Math.cos(x/75-t*.47+c)+h*.015*Math.sin(x/23+t*1.3)
  const tall=h*(.24+.09*Math.sin(x/47+t*.8+c*3)+.05*Math.sin(x/19-t*1.6))
  ctx.globalAlpha=[.5,.34,.2][c]*(.45+.55*Math.sin(x/170+t*.4+c*4)**2)*(.72+.28*Math.sin(x/9+t*2.6+c))
  ctx.drawImage(auroraStrip,x,foot-tall,6,tall)
 }
 ctx.globalAlpha=1
}
function sky(h){
 seed=13
 for(let i=0;i<95;i++){let x=rand()*1280,y=rand()*h*.65;rect(x,y,3,3,white);if(i%9===0){rect(x-4,y,11,2,white);rect(x,y-4,2,11,white)}}
 // Moon with a halo and craters. It lights the scene from the right.
 const m=h/348*30+8,mx=1150,my=h*.2+m*.2
 for(let k=5;k>0;k--)oval(mx,my,m*(1+k*.2),m*(1+k*.2),'rgba(200,240,255,.05)')
 oval(mx,my,m,m,'#cfe6fb');oval(mx+m*.1,my-m*.08,m*.86,m*.86,'#f6fcff')
 for(const [cx,cy,cr] of [[-.34,-.2,.2],[.26,.34,.15],[-.05,.42,.1],[.38,-.3,.09]])oval(mx+cx*m,my+cy*m,cr*m,cr*m,'#d5e9fb')
 for(let layer=0;layer<2;layer++){
 let before=0
 for(let x=0;x<1280;x+=6){
 let y=Math.round((h*(.50+.18*layer)+Math.abs(((x+100*layer)%360)-180)*h/900+Math.sin(x/16)*6)/6)*6
 const cap=6*Math.floor(2+rand()*2+3*Math.sin(x/32)**2)
 rect(x,y,6,h-y,layer?'#397cc0':'#669ce4')
 rect(x,y,6,cap,layer?'#b2e1ff':'#edfaff')
 // Slopes facing away from the moon are shaded; lit slopes get a soft band under the snow cap.
 if(y<before){rect(x,y,6,cap,layer?'#86bfec':'#c2defa');rect(x,y+cap,6,h-y-cap,'#10234b26')}
 else rect(x,y+cap,6,12,'#ffffff24')
 before=y
 }
 }
 for(let i=0;i<65;i++)pine(rand()*1280,h+10,(home?3:1)+rand()*(home?7:3))
 rect(0,h-8,1280,26,white);rect(0,h-3,1280,3,'#d3ecff')
}
function rink(){
 const W=FIELD.width
 rect(0,112,W,608,'#8cc8ef');rect(0,124,W,565,navy)
 // Glass above the far boards: posts and reflections.
 for(let x=20;x<W;x+=96){rect(x,112,3,12,'#5f9fd0');rect(x+22,115,26,2,'#c9ecff');rect(x+54,119,12,2,'#b4e0fb')}
 rect(0,124,W,2,'#2c4a86')
 rect(12,128,W-24,552,white);rect(36,136,W-72,530,'#cef3ff')
 // Ice shading: brighter toward the far boards, cooler toward the near edge, darker in the corners.
 let shade=ctx.createLinearGradient(0,136,0,666)
 shade.addColorStop(0,'#ffffff66');shade.addColorStop(.45,'#ffffff00');shade.addColorStop(1,'#6fb6e62e')
 rect(36,136,W-72,530,shade)
 shade=ctx.createRadialGradient(W/2,400,260,W/2,400,860)
 shade.addColorStop(0,'#3f8fc800');shade.addColorStop(1,'#3f8fc840')
 rect(36,136,W-72,530,shade)
 // Reflected light streaks across the ice.
 ctx.save();ctx.beginPath();ctx.rect(36,136,W-72,530);ctx.clip()
 for(const [x,w,alpha] of [[180,90,.16],[330,26,.12],[640,140,.13],[860,34,.1],[1130,110,.15],[1330,30,.1]]){
  ctx.fillStyle='rgba(255,255,255,'+alpha+')'
  ctx.beginPath();ctx.moveTo(x+170,136);ctx.lineTo(x+170+w,136);ctx.lineTo(x+w,666);ctx.lineTo(x,666);ctx.fill()
 }
 ctx.restore()
 seed=15
 for(let i=0;i<500;i++){
 let x=rand()*(W-110)+38,y=rand()*510+146
 for(let j=0;j<3;j++)rect(x+6*j,y-j*2,7,2,i%3?'#efffff':'#b1e7fc')
 }
 // Painted lines sit under the ice surface: a darker edge on one side, a highlight on the other.
 for(let x of [460,1076]){rect(x-5,136,10,530,'#77bafa');rect(x+3,136,2,530,'#5ea4ec');rect(x-5,136,2,530,'#a2d2ff')}
 rect(764,136,8,530,'#f1849b');rect(770,136,2,530,'#e06a86');rect(764,136,2,530,'#ffb3c2')
 oval(768,400,125,125,'#72b6ee',6);oval(768,400,14,14,'#72b6ee');oval(766,398,6,6,'#9bd0fb')
 for(let x of [274,1262])for(let y of [264,536]){
 oval(x,y,78,78,'#ff98a8',4);oval(x,y,11,11,'#fb778a');oval(x-3,y-3,4,4,'#ffb9c4')
 for(const sx of [-1,1])for(const sy of [-1,1]){rect(x+sx*22-2,y+sy*14-1,4,2,'#ff98a8');rect(x+sx*22-(sx>0?-2:16)-2,y+sy*14-1,14,2,'#ff98a8')}
 }
 // Boards: shadow cast onto the ice, kick plate and panel seams.
 rect(36,136,W-72,7,'#4f9bd338');rect(36,143,W-72,4,'#4f9bd31c')
 rect(36,136,7,530,'#4f9bd32a');rect(W-43,136,7,530,'#4f9bd32a')
 rect(36,661,W-72,5,'#ffffff80')
 rect(12,133,W-24,3,'#ffd84a');rect(12,666,W-24,3,'#ffd84a');rect(12,677,W-24,3,'#d7e6f5')
 for(let x=60;x<W;x+=96){rect(x,128,2,5,'#b9cfe6');rect(x,669,2,8,'#b9cfe6')}
 rect(33,136,3,530,'#ffd84a');rect(W-36,136,3,530,'#ffd84a')
 for(let x of [FIELD.goalX,W-FIELD.goalX]){
 let left=x===55,c=left?blue:red,lite=left?'#55ceff':'#ff9074',dark=left?'#1844ae':'#ae2143',h=FIELD.goalHalf
 rect(x-2,136,4,530,'#f1849b')
 ctx.save();ctx.translate(x,400);if(!left)ctx.scale(-1,1)
 // Crease with an outline and a lighter centre.
 oval(0,0,83,h+6,'#77cbff');oval(4,0,62,h-20,'#93d8ff');oval(0,0,82,h+5,'#f1849b',3)
 // Shadow the goal throws on the ice.
 rect(-50,-h-2,64,2*h+22,'#1d4f8e33')
 // Frame, then a net that darkens toward the back.
 rect(-57,-h-12,62,2*h+24,navy)
 let net=ctx.createLinearGradient(-50,0,0,0);net.addColorStop(0,'#35567f');net.addColorStop(1,'#7399c4')
 rect(-50,-h,50,2*h,net)
 ctx.save();ctx.beginPath();ctx.rect(-50,-h,50,2*h);ctx.clip()
 ctx.strokeStyle='#e4effa';ctx.lineWidth=1.5;ctx.beginPath()
 for(let k=-h-60;k<h+60;k+=10){ctx.moveTo(-50,k);ctx.lineTo(0,k+50);ctx.moveTo(-50,k+50);ctx.lineTo(0,k)}
 ctx.stroke();ctx.restore()
 rect(-50,-h,50,7,'#10234b66');rect(-50,h-5,50,5,'#10234b33');rect(-50,-h,6,2*h,'#10234b40')
 // Back bar, side bars and the front crossbar in team colour, each with a highlight and a shaded edge.
 rect(-55,-h-6,5,2*h+12,'#aebed3');rect(-55,-h-6,2,2*h+12,'#e6eef8')
 for(let y of [-h-12,h]){rect(-56,y,72,12,navy);rect(-54,y+2,68,8,c);rect(-54,y+2,68,2,lite);rect(-54,y+8,68,2,dark);rect(10,y+2,4,8,white)}
 rect(-2,-h,8,2*h,navy);rect(0,-h,4,2*h,c);rect(0,-h,1,2*h,lite);rect(3,-h,1,2*h,dark)
 // Goal lamp behind the net.
 oval(-28,0,9,9,navy);oval(-28,0,6,6,dark);oval(-30,-2,2,2,lite)
 ctx.restore()
 }
}
// The puck as a short cylinder: ice shadow, ridged side wall, top face with a rim highlight.
function puck(x,y,k=1){
 x=Math.round(x);y=Math.round(y)
 oval(x+3*k,y+6*k,17*k,8*k,'#1d4f8e3d')
 oval(x,y,16*k,11*k,'#0a1836');rect(x-16*k,y-5*k,32*k,5*k,'#0a1836')
 oval(x,y-1*k,15*k,10*k,'#1b2d57')
 for(let i=-11;i<=11;i+=5.5)rect(x+i*k-k,y+(3-Math.abs(i)*.18)*k,2*k,5*k,'#34497a')
 oval(x,y-5*k,16*k,10*k,navy);oval(x,y-5*k,14*k,8*k,'#3b4d78');oval(x+1*k,y-4*k,9.5*k,5*k,'#4a5f8f')
 ctx.strokeStyle='#c9dcff';ctx.lineWidth=2*k;ctx.beginPath();ctx.ellipse(x,y-5*k,12*k,6.5*k,0,3.3,4.7);ctx.stroke()
 rect(x-8*k,y-9*k,7*k,2*k,white);rect(x+2*k,y-8*k,3*k,2*k,'#c9dcff')
}
// Background life: twinkling stars and aurora shimmer in the sky.
function ambient(now,h){
 if(calm)return
 for(let k=0;k<12;k++){
  const x=(k*397+90)%1260+10,y=(k*89+17)%Math.max(20,h*.5),t=Math.sin(now/260+k*2.4)
  if(t>.55){const n=t>.85?5:3;rect(x-n,y,2*n+1,1,white);rect(x,y-n,1,2*n+1,white)}
 }
}
const sprite=[
'    ########    ',
'  ##bbbbbbbb##  ',
' #bbllllllbbbb# ',
' #blbbbbbbbbdd# ',
'##wwwwwwwwwwww##',
'#dddddwwwwddddD#',
'#dd##########dd#',
'#dd#ssssssss#dd#',
'#dd#ss#sss#s#dd#',
' ##sssp sspss## ',
'  ##ssssssss##  ',
'   ##########   ',
'  #bbwwwwwbbb#  ',
' #blbbbbbdbblb# ',
' #dd#bbwbdb#dd# ',
'  ##wwwwwwww##  ',
'   #dddddddd#   ',
'   ####  ####   ',
'  #wwd#  #dww#  ',
'  #####  #####  ']
// In-between frames. Each falls back to the original frame it sits next to.
const inbetween={blink:'idle',glide:'idle',skate1:'idle',skate2:'idle',wind:'swing',charge:'swing',follow:'shot',over:'shot',recover:'idle',dash0:'dash',skid:'idle',hit0:'hit',hit2:'hit',getup:'idle'}
const heroFrames=new Map()
const loadedSets=new Set()
function preload(winter){
 if(typeof Image==='undefined'||loadedSets.has(winter))return
 loadedSets.add(winter)
 for(const team of winter?['snowman','santa']:['blue','red'])for(const action of ['idle','dash','hit','swing','shot',...Object.keys(inbetween)]){
  const key=team+'-'+action,img=new Image()
  img.onload=()=>heroFrames.set(key,img)
  img.onerror=()=>console.warn('선수 이미지 로드 실패',img.src)
  img.src=(winter?'/assets/skins/':'/assets/hero/')+key+'.png'
 }
}
preload(false)
// Animation state and effects. Client-side only: nothing here is sent to the server.
const calm=typeof matchMedia==="function"&&matchMedia('(prefers-reduced-motion: reduce)').matches
const anim=[],parts=[],marks=[],ghosts=[]
const rest={recover:0,getup:0,blink:1}
let clock=0,shake=0,puckWas=null,fxMode='',fxGame=null
function state(i){
 return anim[i]||(anim[i]={recover:0,getup:0,spray:0,blink:1+Math.random()*3,hit:0,dash:0,swing:0,c:null,u:0,v:0,mx:null,my:0})
}
function heroFrame(redTeam,action,i){
 if((g.skins?.[i]??g.skin)==='winter'){
  const prefix=redTeam?'santa-':'snowman-'
  const skin=heroFrames.get(prefix+action)||heroFrames.get(prefix+inbetween[action])||heroFrames.get(prefix+'idle')
  if(skin)return skin
 }
 const team=redTeam?'red-':'blue-'
 return heroFrames.get(team+action)||heroFrames.get(team+inbetween[action])
}
// Pick the frame for the actor's current state. Timers count down, so larger means earlier.
function pose(a,st){
 if(a.hit)return a.hit>.35?'hit0':a.hit>.27?'hit':a.hit>.12?'hit2':a.hit>.05?'hit':'hit0'
 if(a.dash)return a.dash>.16?'dash0':'dash'
 if(a.swing&&!a.stop&&!a.lock)return a.swing>.17?'swing':a.swing>.12?'follow':a.swing>.05?'shot':'over'
 if(st.getup>0)return 'getup'
 if(a.stop>0||a.lock>0)return Math.max(a.stop||0,a.lock)>.12?'skid':'recover'
 if(st.recover>0)return 'recover'
 if(a.c!==null)return a.c<.12?'wind':'charge'
 const speed=Math.hypot(a.u,a.v)
 if(speed>30){
  if(!a.k[0]&&!a.k[1])return 'skid'
  return speed<175?'skate1':speed<275?'skate2':'glide'
 }
 return st.blink<0?'blink':'idle'
}
function spark(x,y,u,v,life,size,color,kind='chip'){
 if(parts.length<420)parts.push({x,y,u,v,life,max:life,size,color,kind})
}
function burst(x,y,n,speed,colors,life,size,dir=null,spread=6.283){
 for(let k=0;k<n;k++){
  const ang=dir===null?Math.random()*6.283:dir+(Math.random()-.5)*spread,v=speed*(.35+Math.random()*.65)
  spark(x,y,Math.cos(ang)*v,Math.sin(ang)*v*.6,life*(.6+Math.random()*.4),size,colors[k%colors.length])
 }
}
function ring(x,y,color,size=20,grow=46,life=.3,delay=0){
 parts.push({x,y,u:0,v:0,life,max:life,size,grow,color,kind:'ring',delay})
}
function animate(dt){
 const p=g.p,live=g.mode==='play',ice=[white,'#b1e7fc']
 if(fxGame!==g.id){fxGame=g.id;anim.length=parts.length=marks.length=ghosts.length=0;shake=0;puckWas=null}
 for(const a of g.a){
  const s=state(a.i),speed=Math.hypot(a.u,a.v),feet=a.y+4,r=a.i>=teamSize(g)
  s.recover=Math.max(0,s.recover-dt);s.getup=Math.max(0,s.getup-dt)
  if((s.blink-=dt)<-.13)s.blink=1.5+Math.random()*3.5
  if(live){

   s.spray-=dt
   // Blade marks on the ice and a little snow behind a fast skater.
   if(speed>60||a.dash){
    if(s.mx===null||Math.hypot(a.x-s.mx,a.y-s.my)>70){s.mx=a.x;s.my=a.y}
    else if(Math.hypot(a.x-s.mx,a.y-s.my)>12){
     marks.push({x:s.mx,y:s.my+5,x2:a.x,y2:a.y+5,life:1.5});s.mx=a.x;s.my=a.y
     if(marks.length>320)marks.shift()
    }
   }else s.mx=null
   const ax=a.u-s.u,ay=a.v-s.v
   if(Math.hypot(ax,ay)>38&&s.spray<0&&!a.hit){
    // Hard push-off or reversal: snow sprays against the new direction.
    s.spray=.07;burst(a.x,feet,5,190,ice,.34,5,Math.atan2(-ay,-ax),1.5)
   }else if(speed>250&&s.spray<0){
    s.spray=.05;burst(a.x-a.u/speed*16,feet,1,80,ice,.28,4,Math.atan2(-a.v,-a.u),1.2)
   }
   if(a.dash){
    if(!s.dash){burst(a.x,feet,12,300,ice,.42,6,Math.atan2(-a.dy,-a.dx),1.4);ring(a.x,feet,white,16,40,.25)}
    ghosts.push({i:a.i,x:a.x,y:a.y,r,flip:(a.dx<0)!==r,life:.17})
    spark(a.x-a.dx*24+(Math.random()-.5)*30,a.y-12-Math.random()*70,-a.dx*620,-a.dy*620,.11,3,white,'line')
   }
   if(a.hit&&!s.hit){
    burst(a.x,a.y-50,16,360,[yellow,white,'#ff9a3c'],.48,7)
    spark(a.x,a.y-50,0,0,.16,30,white,'pow');ring(a.x,a.y-50,yellow,18,60,.28)
    shake=Math.max(shake,.24)
   }
   if(!a.hit&&s.hit)s.getup=.2
   if(!a.swing&&s.swing&&!a.hit)s.recover=.1
   if(a.c!==null&&Math.random()<dt*(5+16*a.c/.8)){
    // Sparkles rise beside the player, clear of the face.
    const off=(Math.random()<.5?-1:1)*(30+Math.random()*18)
    spark(a.x+off,feet-Math.random()*8,0,-60-Math.random()*60,.45,2,a.c>=.8?white:yellow,'star')
   }
   if(a.c===null&&s.c!==null&&a.swing&&p.o<0){
    // Shot released: slash at the stick and ice thrown along the shot, scaled by power.
    const t=clamp(Math.hypot(p.u,p.v)/MAX_SHOT,0,1),dir=Math.atan2(a.dy,a.dx)
    parts.push({x:a.x+a.dx*20,y:a.y-14+a.dy*20,u:0,v:0,life:.17,max:.17,size:30+34*t,color:t>.7?yellow:white,kind:'slash',dir})
    burst(p.x,p.y,4+Math.round(12*t),220+380*t,[white,'#b1e7fc',yellow],.36,5,dir,1.1)
    if(t>.7)shake=Math.max(shake,.12)
   }
  }
  s.hit=a.hit;s.dash=a.dash;s.swing=a.swing;s.c=a.c;s.u=a.u;s.v=a.v
 }
 if(live&&puckWas){
  if(p.o<0&&puckWas.o<0){
   const sp=Math.hypot(p.u,p.v)
   if(p.v*puckWas.v<0&&Math.abs(puckWas.v)>80)burst(p.x,p.y,7,170,ice,.3,4,p.v>0?1.571:-1.571,2.4)
   if(p.u*puckWas.u<0&&Math.abs(puckWas.u)>80)burst(p.x,p.y,8,200,[white,yellow],.3,4,p.u>0?0:3.142,2.4)
   if(sp>650&&Math.random()<.6)spark(p.x,p.y-4,(Math.random()-.5)*50,(Math.random()-.5)*50,.26,3,sp>1100?yellow:white,'star')
  }
  if(p.o>=0&&puckWas.o!==p.o)ring(p.x,p.y,p.o<teamSize(g)?'#55ceff':'#ff9074',14,26,.22)
 }
 puckWas={u:p.u,v:p.v,o:p.o}
 if(g.mode==='goal'&&fxMode==='play'){
  // Goal: shockwaves from the goal mouth, a net flash and a burst of ice.
  const gx=g.scored?FIELD.goalX:FIELD.width-FIELD.goalX
  for(let k=0;k<3;k++)ring(gx,p.y,k===1?yellow:white,24,150,.5,k*.11)
  burst(gx,p.y,40,560,[white,yellow,red,blue],.9,7,g.scored?0:3.142,2.6)
  if(!calm)parts.push({x:gx,y:FIELD.centerY,u:0,v:0,life:.32,max:.32,size:0,color:white,kind:'flash',side:g.scored})
  shake=Math.max(shake,.42)
 }
 fxMode=g.mode
 const drag=Math.pow(.05,dt)
 for(let k=parts.length-1;k>=0;k--){
  const q=parts[k]
  if(q.delay>0){q.delay-=dt;continue}
  if((q.life-=dt)<=0){parts.splice(k,1);continue}
  q.x+=q.u*dt;q.y+=q.v*dt
  if(q.kind==='chip'){q.u*=drag;q.v*=drag}
 }
 for(let k=marks.length-1;k>=0;k--)if((marks[k].life-=dt)<=0)marks.splice(k,1)
 for(let k=ghosts.length-1;k>=0;k--)if((ghosts[k].life-=dt)<=0)ghosts.splice(k,1)
 shake=Math.max(0,shake-dt)
}
function drawUnder(){
 if(!calm){
  // Glints that wander over the ice, and a slow band of light sweeping across it.
  for(let k=0;k<14;k++){
   const slot=Math.floor(clock/900+k*.37),t=(clock/900+k*.37)%1,n=t<.5?t*8:(1-t)*8
   const x=60+(slot*7919+k*613)%(FIELD.width-120),y=150+(slot*104729+k*331)%500
   rect(x-n,y,2*n+1,2,white);rect(x,y-n,2,2*n+1,white)
  }
  const sweep=(clock*.06)%(FIELD.width+700)-350
  ctx.fillStyle='#ffffff14';ctx.beginPath();ctx.moveTo(sweep+160,136);ctx.lineTo(sweep+260,136);ctx.lineTo(sweep+100,666);ctx.lineTo(sweep,666);ctx.fill()
 }
 if(g.mode==='goal'){
  // The lamp behind the scored-on goal flashes.
  const gx=g.scored?FIELD.goalX-28:FIELD.width-FIELD.goalX+28,on=calm||clock%260<130
  oval(gx,400,on?26:14,on?26:14,'#ff3b4e33');oval(gx,400,8,8,on?'#ff5a5a':'#ae2143');if(on)oval(gx-2,400-2,3,3,white)
 }
 ctx.lineWidth=2;ctx.strokeStyle='#86c2ea'
 for(const m of marks){
  ctx.globalAlpha=Math.min(1,m.life)*.6
  for(const off of [-7,7]){ctx.beginPath();ctx.moveTo(m.x+off,m.y);ctx.lineTo(m.x2+off,m.y2);ctx.stroke()}
 }
 // Afterimages of a dashing player.
 ctx.imageSmoothingEnabled=false
 for(const q of ghosts){
  const frame=heroFrame(q.r,'dash',q.i);if(!frame)continue
  ctx.globalAlpha=q.life/.17*.38
  ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y));ctx.scale(q.flip?-1:1,1);ctx.drawImage(frame,-80,-105,160,128);ctx.restore()
 }
 ctx.globalAlpha=1
}
function drawFx(){
 for(const q of parts){
  if(q.delay>0)continue
  const t=q.life/q.max,x=q.x,y=q.y
  ctx.globalAlpha=Math.min(1,t*2)
  if(q.kind==='chip'){const n=Math.max(2,Math.ceil(q.size*(.4+.6*t)));rect(x-n/2,y-n/2,n,n,q.color)}
  else if(q.kind==='star'){const n=q.size;rect(x-n*1.5,y-n/2,n*3,n,q.color);rect(x-n/2,y-n*1.5,n,n*3,q.color)}
  else if(q.kind==='line'){ctx.strokeStyle=q.color;ctx.lineWidth=q.size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-q.u*.07,y-q.v*.07);ctx.stroke()}
  else if(q.kind==='ring'){const n=q.size+(1-t)*q.grow;oval(x,y,n,n*.5,q.color,2+4*t)}
  else if(q.kind==='pow'){
   // Eight-point impact star.
   const n=q.size*(1.3-t*.5)
   for(const [w,h] of [[n*2.2,6],[6,n*2.2],[n*1.3,n*.5],[n*.5,n*1.3]])rect(x-w/2,y-h/2,w,h,q.color)
   rect(x-n*.4,y-n*.4,n*.8,n*.8,yellow)
  }else if(q.kind==='slash'){
   ctx.strokeStyle=q.color;ctx.lineWidth=3+7*t;ctx.lineCap='butt'
   ctx.beginPath();ctx.ellipse(x,y,q.size,q.size*.62,0,q.dir-1.25+(1-t)*.9,q.dir+1.05);ctx.stroke()
  }else if(q.kind==='flash'){ctx.globalAlpha=t*.75;rect(q.side?0:FIELD.width-60,FIELD.centerY-FIELD.goalHalf-12,60,2*FIELD.goalHalf+24,white)}
 }
 ctx.globalAlpha=1
}
function player(a,scale=4,show=true,own=null){
 let x=Math.round(a.x),y=Math.round(a.y),r=a.i>=teamSize(g),c=r?red:blue
 // Tackling also starts the swing timer. Show dash until movement ends.
 const st=own||anim[a.i]||rest,action=pose(a,st),moving=action.startsWith('skate')
 const frame=heroFrame(r,action,a.i)
 if(a.c!==null){
  // Charge ring grows with shot power and blinks at full power.
  const t=power(a.c)/MAX_SHOT,full=a.c>=.8
  oval(x,y+4,34+t*20,10+t*6,full&&clock%140<70?white:yellow,3)
  if(full)oval(x,y+4,26,7,'#ffe34e55')
 }
 if(frame){
  // Small bob: breathing at rest, a hop on each stride, a tremble at full charge.
  if(action==='idle'||action==='blink')y+=Math.round(Math.sin(clock/380+a.i*1.7)*1.2)
  else if(moving)y-=2
  else if(action==='charge'&&a.c>=.8)x+=clock%90<45?1:-1
  // Blue faces right and red faces left. Feet are anchored at (80,105).
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y)
  ctx.scale((a.dx<0)!==r?-scale/4:scale/4,scale/4)
  ctx.drawImage(frame,-80,-105,160,128);ctx.restore()
  y=Math.round(a.y)
 }else{
  let colors={'#':navy,b:c,l:r?'#ff9074':'#55ceff',d:r?'#ae2143':'#1844ae',D:navy,s:'#ffce97',w:white,p:'#f38875',' ':'#ffce97'}
  oval(x,y+3,scale*9,scale*2,'#4483b84d')
  ctx.save();ctx.translate(x,y);ctx.scale(a.dx<0?-scale:scale,scale)
  if(a.hit)ctx.rotate(-.38)
  if(a.dash)ctx.rotate(.18)
  sprite.forEach((row,j)=>[...row].forEach((k,i)=>{if(k!==' '||j===9&&i===7)rect(i-8,j-19,1,1,colors[k])}))
  ctx.translate(6,-5);ctx.rotate(a.swing? (a.swing>.11?.9:-.6):-.18)
  rect(-1,-2,2,8,navy);rect(1,4,5,2,navy);rect(2,4,2,1,white);ctx.restore()
 }
 if(a.hit||st.getup>0)for(let k=0;k<3;k++){
  // Dizzy stars circle the helmet.
  const ang=clock/110+k*2.094,sx=x+Math.cos(ang)*30,sy=y-102+Math.sin(ang)*8
  rect(sx-5,sy-1,10,3,navy);rect(sx-1,sy-5,3,10,navy);rect(sx-3,sy,6,1,yellow);rect(sx,sy-3,1,6,yellow)
 }
 if(!show)return
 rect(x-36,y-111,72,26,c);txt(g.solo?(a.i===0?'P1':'AI'):g.coop?(a.i<2?'P'+(a.i+1):'AI '+(a.i-1)):'COM'+(a.i+1),x,y-91,18)
 if(me===a.i){
 for(let j=0;j<5;j++)rect(x-15+3*j,y-132+3*j,30-j*6,3,navy)
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(a.dy,a.dx));for(let j=0;j<6;j++)rect(51+j*3,-12+j*2,3,24-j*4,navy);ctx.restore()
 }
 if(a.c!==null||a.cd){rect(x-38,y+17,76,10,navy);rect(x-35,y+20,70*(a.c!==null?power(a.c)/MAX_SHOT:1-a.cd/1.2),4,a.c!==null?yellow:white)}
}
function logo(){
 let font={I:'11111 00100 00100 00100 00100 00100 11111',C:'01111 11000 11000 11000 11000 11000 01111',E:'11111 11000 11000 11110 11000 11000 11111',O:'01110 11001 11001 11001 11001 11001 01110',K:'11001 11011 11110 11100 11110 11011 11001',Y:'11001 11001 11001 01110 00100 00100 00100',H:'11001 11001 11001 11111 11001 11001 11001'}
 for(let l of [2,1,0])[...'ICEHOCKEY'].forEach((ch,i)=>font[ch].split(' ').forEach((row,j)=>[...row].forEach((v,k)=>{
 if(v==='1'){let e=l===2?7:l===1?3:0;rect(231+86*i+(i>=3?42:0)+14*k+(6-j)*3-e,92+j*17-e+l*6,14+2*e,17+2*e,l===2?navy:l===1?'#2778cc':i<3?(j<4?white:'#91efff'):(j<4?'#fff47b':'#ffbd39'))}
 })))
}
// Render static scenery once per screen. Keep the entire rink for camera panning.
function layer(width,height,paint){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const screen=ctx
 try{ctx=canvas.getContext('2d');paint()}finally{ctx=screen}
 return canvas
}
function scenery(){
 const skyLayer=layer(1280,home?720:112,()=>{
  sky(home?348:118)
  if(home){
   logo()
   ctx.save();ctx.translate(0,255);ctx.scale(1280/FIELD.width,2/3);rink();ctx.restore()
  }
 })
 const ice=home?null:layer(FIELD.width,608,()=>{ctx.translate(0,-112);rink()})
 const back=layer(1280,home?360:112,()=>skyBack(home?348:118))
 return {home,back,skyLayer,ice}
}
const depthOrder=[]
const byDepth=(a,b)=>a.y-b.y
const homeX=[300,144,980,1136],homeY=[505,563,505,563]
let bg,prevMode='',last=performance.now(),acc=0
function draw(now){
 let elapsed=Math.min(.2,(now-last)/1000);last=now
 if((testing||(online&&!lost&&now-lastSync<180))&&!home&&(g.mode==='play'||g.mode==='count'||g.mode==='goal')){acc+=elapsed;while(acc>=1/60){tick(g,g.coop||g.solo);acc-=1/60}}

 clock=now
 if(home){anim.length=parts.length=marks.length=ghosts.length=0;shake=0;fxMode=''}else animate(elapsed)
 let p=g.p,a=g.a[me],sec=Math.ceil(g.t)
 if(prevMode!==g.mode){
 if(g.mode==='play'&&me>=0)sendKeys()
 prevMode=g.mode
 }
 if(bg?.home!==home)bg=scenery()
 ctx.drawImage(bg.back,0,0);aurora(now,home?348:118);ctx.drawImage(bg.skyLayer,0,0)
 ambient(now,home?348:118)
 if(home){
 for(let i=0;i<4;i++)player({...g.a[i],x:homeX[i],y:homeY[i]+Math.sin(now/300+i)*3},i%2?5:6,false,{...rest,blink:(now/1000+i*1.3)%3.4-.13})
 puck(640,613,1.35)
 }else{
 let target=clamp((a?.x??FIELD.width/2)*.58+p.x*.42-640,0,FIELD.width-1280)
 cam+=(target-cam)*(1-Math.pow(.89,60*Math.max(0,elapsed)))
 // Screen shake on tackles, hard shots and goals. The rink colour fills the uncovered strip.
 const jolt=calm?0:shake*26,view=clamp(Math.round(cam+Math.sin(now/23)*jolt),0,FIELD.width-1280)
 rect(0,112,1280,608,'#8cc8ef')
 ctx.save();ctx.translate(-view,Math.round(Math.cos(now/17)*jolt*.7));ctx.drawImage(bg.ice,0,112)
 drawUnder()
 if(p.o<0){
  // Puck trail: longer and brighter the faster it travels.
  const fast=Math.hypot(p.u,p.v),n=fast>1000?9:fast>600?6:4
  for(let j=n;j>0;j--)oval(p.x-j*p.u*.012,p.y-j*p.v*.012,Math.max(3,13-j),Math.max(2,9-j),fast>1000?'#ffe34e66':fast>600?'#ffffff77':'#418ec744')
 }
 depthOrder.length=g.a.length
 for(let i=0;i<g.a.length;i++)depthOrder[i]=g.a[i]
 for(const b of depthOrder.sort(byDepth))player(b)
 puck(p.x,p.y)
 if(p.o>=0)oval(p.x,p.y,20,16,p.o<teamSize(g)?blue:red,3)
 drawFx()
 ctx.restore()
 if(p.x<cam+10||p.x>cam+1270)txt(p.x<cam+10?'◀ ●':'● ▶',p.x<cam+10?48:1232,p.y,24,navy)
 rect(198,14,884,81,navy);rect(205,21,338,67,blue);rect(737,21,338,67,red)
 txt(g.n[0],345,65,27,white,250);txt(g.n[1],934,65,27,white,250)
 txt(g.s[0],502,71,46);txt(g.s[1],778,71,46)
 txt(String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'),640,69,43,sec<=10?'#ff726f':white)
 rect(455,698,370,14,navy)
 for(let b of g.a)rect(457+b.x*364/FIELD.width,700,10,9,b.i<teamSize(g)?'#55caff':'#ff6777')
 rect(457+p.x*364/FIELD.width,696,6,16,yellow)
 let end=g.mode==='end',tie=g.s[0]===g.s[1],winner=g.s[0]>g.s[1]?0:1
 let title=lost?'서버 재연결 중':({count:Math.ceil(g.wait),goal:g.n[g.scored]+'  GOAL!',paused:'일시정지',disconnect:'좌석 재접속 대기',lobby:'경기 준비 중',end:tie?'무승부':me<0?g.n[winner]+' 승리':winner===Math.floor(me/teamSize(g))?'승리!':'패배'})[g.mode]
 if(title){
 rect(232,277,816,end?240:130,'#081939ed');txt(title,640,363,58,yellow,766)
 if(end&&testing)txt('Enter로 다시 테스트',640,553,20,navy)
 if(end&&online&&window.autoReady)txt(g.solo?'Enter를 누르면 AI와 재경기가 시작됩니다':'모두 Enter를 누르면 재경기가 시작됩니다',640,553,20,navy)
 if(end){txt(g.names.slice(0,teamSize(g)).join(' · ')+'   '+g.s.join(' : ')+'   '+g.names.slice(teamSize(g)).join(' · '),640,430,26,white,780);txt(g.status||'연습 경기 · 순위 미등록',640,480,20)}
 if(g.mode==='goal')for(let i=0;i<80;i++)rect(i*61%1280,(now*.25+i*131)%720,9,14,[white,yellow,red,blue][i%4])
 }
 }
 for(let i=0;i<105;i++)rect((i*157+now*.018)%1280,(i*91+now*(.035+i%4*.01))%720,i%3+2,i%3+2,'#ffffffbb')
 requestAnimationFrame(draw)
}
function sendKeys(){
 const k=moveKeys(keys)
 if((!online&&!testing)||lost||me<0||g.mode!=='play')return
 const current=g.a[me].k
 if(current[0]!==k[0]||current[1]!==k[1]||current[2]!==k[2])input(g,me,k)
 command('key',{k})

}
let keyOrder=0
for(let type of ['keydown','keyup'])addEventListener(type,e=>{
 if(type==='keyup'&&keys[e.code]){
  delete keys[e.code];sendKeys();return
 }
 if(controls.open||e.target.closest('button,a')&&['Space','Enter'].includes(e.code))return
 if(e.target.closest('button')&&e.code==='Enter'||e.target.closest("form")||e.target.tagName==="INPUT"||e.repeat)return
 if(type!=='keydown')return
 if(testing&&e.code==='Enter'&&g.mode==='end'){startTest();return}
 if(!online&&!testing)return
 if(e.code==='Enter'){if(me>=0)command('ready');return}
 if(!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))return
 e.preventDefault()
 keys[e.code]=++keyOrder;sendKeys()
})
addEventListener('blur',()=>{keys={};sendKeys()})
setInterval(()=>{
 if(retryKeys)sendKeys()
},150)
requestAnimationFrame(draw)

// Registration and live game state
const link=rinkLink(d=>{if(inRoom)renderState(d)},()=>{
 if(inRoom){lost=true;keys={};lastInput='';warning('재접속 중');schedule(350)}
})
let lastInput='',retryKeys=false
let lastSync=0,inRoom=false,seq=Date.now()*1000,busy=false,timer,queued=[],ready=false,token=sessionStorage.iceToken||crypto.randomUUID()
sessionStorage.iceToken=token
$('panel').hidden=true
$('panel').innerHTML='<span id="who"></span><form id="captainForm" hidden><label><b id="captainLabel"></b> <input id="myTeam" maxlength="12" required aria-label="팀명"></label> <button>팀명 저장</button></form><button id="rdy">준비</button><button id="leave">나가기</button>'
function warning(s){$(online?'msg':'warn').textContent=s}
async function request(body){
 return link.call({...body,token})
}
function previewSkin(skin){
 const selected=skin==='classic'?'classic':'winter'
 $(selected).checked=true
 sessionStorage.iceSkin=selected
 g.skin=selected
 preload(selected==='winter')
}
previewSkin(sessionStorage.iceSkin)
for(const skin of ['classic','winter'])$(skin).onchange=()=>{if($(skin).checked)previewSkin(skin)}
$('gate').onsubmit=async e=>{
 e.preventDefault()
 if(testing||inRoom||restoring||$('register').disabled)return
 const phone=$('phone').value.replace(/[ -]/g,'')
 if(!/^01[016789]\d{7,8}$/.test(phone))return warning('휴대전화 번호를 확인하세요.')
 askRules('register',()=>register(phone))
}
async function register(phone){
 $('register').disabled=true;warning('')
 try{
 const d=await request({op:'register',device:deviceId(),name:$('name').value,phone,skin:g.skin})
 if(d.error)return warning(d.error)
 $('phone').value=''
 enter(d)
 }catch{warning('서버 연결을 확인하고 다시 신청하세요.')}
 finally{$('register').disabled=false}
}
$('cancelWait').onclick=()=>command('leave')
function enter(d){
 inRoom=true;sessionStorage.iceSeat='1'
 renderState(d);schedule(0)
}
let captainState=''
$('captainForm').onsubmit=e=>{
 e.preventDefault()
 if(!$('captainForm').hidden)command('captainName',{name:$('myTeam').value.trim()})
}
function renderState(d){
 if(d.waiting){
  captainState='';$('captainForm').hidden=true
  if(online){g=game();keys={};lastInput=''}
  online=false;home=true;me=-1;lost=false
  previewSkin(d.skin??sessionStorage.iceSkin)
  $('gate').hidden=false;$('signup').hidden=true;$('waiting').hidden=false
  $('waitingName').textContent=d.name+' · 배정 대기 중'
  $('panel').hidden=true
  return
 }
 if(d.me<0)return exitRoom()
 if(!online){document.activeElement?.blur();$('gate').hidden=true}
 online=true;home=false
 lastSync=performance.now();lost=false;g=d.g;if(g.skin==="winter"||g.skins?.includes("winter"))preload(true);acc=0;window.autoReady=d.auto
 const lobby=['lobby','end'].includes(g.mode)
 me=d.me
 if(g.mode!=='play')lastInput=''
 const side=me<teamSize(g)?0:1
 const canName=g.mode==='lobby'&&d.seats[me].captain
 $('captainForm').hidden=!canName
 const stamp=canName?side+':'+g.n[side]:''
 if(canName&&stamp!==captainState){
  $('captainLabel').textContent=side?'홍팀 팀장':'청팀 팀장'
  $('myTeam').value=g.n[side]
 }
 captainState=stamp
 ready=d.seats[me].ready
 if($('panel').hidden===lobby)$('panel').hidden=!lobby
 if(lobby){
 $('who').textContent=g.solo?'싱글플레이 1vs1　'+g.names[0]+' vs '+g.names[1]:(me<teamSize(g)?'청팀':'홍팀')+' · '+g.names[me]+'  /  '+g.names.slice(0,d.seats.length).map((name,i)=>(name||'대기 중')+(d.seats[i]?.captain?' ★':'')+(d.seats[i]?.ready?' ✓':'')).join(' · ')+'  ('+d.seats.filter(s=>s?.ready).length+'/'+d.seats.length+')'
 $('rdy').textContent=ready?'준비 취소':g.mode==='end'?'재경기 준비':'준비 (Enter)'
 $('rdy').hidden=!d.auto&&g.mode==='end'
 }
}
function exitRoom(){sessionStorage.removeItem('iceSeat');sessionStorage.removeItem('iceToken');location.replace('./index.html')}
function schedule(ms){clearTimeout(timer);timer=setTimeout(poll,ms)}
function command(op,data={}){
 if(!inRoom)return
 if(op==='key'){
  const [x,y,space]=data.k
  const signature=g.id+':'+[x,y,Number(space)].join(',')
  if(lost||signature===lastInput){retryKeys=false;return}
  retryKeys=!link.input({op,token,seq:++seq,keys:[data.k],id:g.id})
  if(!retryKeys)lastInput=signature
  return
 }
 queued.push({op,...data,ready:!ready,id:g.id})
 if(!busy)schedule(0)
}
$('rdy').onclick=()=>{$('rdy').blur();command('ready')}
$('leave').onclick=()=>command('leave')
async function poll(){
 if(busy||!inRoom)return
 busy=true
 let job=queued.shift()||{op:'poll'},delay=600
 try{
 const d=await request({...job,seq:++seq})
 if(d.error){
 if(d.error==='등록이 해제되었습니다.'||d.error==='좌석이 해제되었습니다.')return exitRoom()
 warning(d.error)
 }else{
 warning('');renderState(d);if(g.mode==='play'){lastInput='';sendKeys()}
 delay=2000
 }
 }catch{lost=true;warning('서버에 다시 연결하는 중입니다.');lastInput=''}
 finally{busy=false;schedule(queued.length?5:delay)}
}
const rules=$('rules')
let pending=null,restoring=!!sessionStorage.iceSeat
function askRules(mode,proceed){
 if(rules.open||pending)return
 pending=proceed
 $('rulesMode').textContent=mode==='test'?'테스트 모드 · AI와 1대1로 진행하며 경기 기록은 저장되지 않습니다.':'동의하면 참가 신청을 전송합니다.'
 rules.showModal()
 rules.querySelector?.('.rulesBody').scrollTo(0,0)
}
rules.onclose=()=>{if(!rules.open)pending=null}
$('decline').onclick=()=>{pending=null;rules.close()}
$('agree').onclick=()=>{
 if(!rules.open||!pending)return
 const proceed=pending
 pending=null;rules.close();proceed()
}
$('ice').onclick=e=>{
 if(!home||testing||inRoom||restoring||$('register').disabled)return
 const box=$('ice').getBoundingClientRect()
 const x=(e.clientX-box.left)*1280/box.width,y=(e.clientY-box.top)*720/box.height
 // The H is a slanted 5 by 7 pixel glyph following ICE.
 const left=531+3*(6-clamp(Math.floor((y-92)/17),0,6))
 if(y>=85&&y<=222&&x>=left-6&&x<=left+76)askRules('test',startTest)
}
function startTest(){
 if(inRoom||restoring||online)return
 testing=true;home=false;me=0;lost=false;keys={};acc=0;last=performance.now();cam=(FIELD.width-1280)/2
 const skin=g.skin
 g=game(120,true,true)
 Object.assign(g,{solo:true,skin,id:--testNumber,n:['테스트','AI'],names:['테스트','AI'],status:'테스트 모드 · 기록 미저장'})
 $('gate').hidden=true;$('exitTest').hidden=false
 $('phone').value=$('name').value=''
 document.activeElement?.blur()
}
$('exitTest').onclick=()=>{
 if(!testing)return
 testing=false;home=true;keys={};acc=0;g=game();previewSkin(sessionStorage.iceSkin)
 $('exitTest').hidden=true;$('gate').hidden=false;warning('')
}
if(restoring)request({op:'poll'}).then(d=>{if(d.g||d.waiting)enter(d);else sessionStorage.removeItem('iceSeat')}).catch(()=>warning('연결 후 새로고침하세요.')).finally(()=>{restoring=false})
