const $=id=>document.getElementById(id),ctx=$('ice').getContext('2d'),navy='#10234b',white='#ffffff',yellow='#ffe34e',blue='#1364e6',red='#ef394c'
let g=game(),me=0,home=true,online=false,cam=(FIELD.width-1280)/2,mute=false,audio,keys={},lost=false
let shared=!!window.sharedDefault
const normalHelp=$('help').innerHTML
function showMode(){
 $('label').textContent=shared?'청팀 2인 협동':'AI 연습 경기'
 $('solo').textContent=shared?'혼자 연습':'2인 협동'
 $('start').textContent=shared?'▶　2인 협동 시작':'▶　연습 시작'
 $('help').innerHTML=shared?'<span>P1　<kbd>WASD</kbd> + <kbd>Space</kbd></span><span>P2　<kbd>방향키</kbd> + <kbd>Enter</kbd></span><span>길게 눌러 슛 · 퍽이 없으면 태클</span>':normalHelp
}
$('solo').hidden=location.protocol!=='file:'&&location.pathname!=='/'
$('solo').onclick=()=>{shared=!shared;showMode()}
showMode()
function tone(f,t=.08){
 if(!audio||mute)return
 let o=audio.createOscillator(),v=audio.createGain();o.type='square';o.frequency.value=f;v.gain.value=.038;v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+t);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+t)
}
function wake(){if(!audio&&window.AudioContext)audio=new AudioContext();audio?.resume()}
$('sound').onclick=()=>{wake();mute=!mute;$('sound').textContent=mute?'소리 꺼짐':'소리 켜짐';tone(720)}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function txt(s,x,y,n,c=white,max=1200){ctx.fillStyle=c;ctx.textAlign='center';ctx.font='900 '+n+'px system-ui,sans-serif';ctx.fillText(s,x,y,max)}
function oval(x,y,w,h,c,stroke=0){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fillStyle=ctx.strokeStyle=c;ctx.lineWidth=stroke;if(stroke)ctx.stroke();else ctx.fill()}
let seed=12
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function pine(x,y,s){
 rect(x-s,y-5*s,2*s,5*s,'#203767')
 for(let j=0;j<3;j++)for(let i=0;i<5+j;i++){
 let w=(i+1)*s
 rect(x-w,y-(14-3*j-i)*s,w*2,s,i<2?'#fcffff':i<4?'#9ae2ff':i===4?'#3887ba':'#195185')
 }
}
function sky(h){
 seed=13
 let grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#13255e');grad.addColorStop(.44,'#296ec0');grad.addColorStop(1,'#a5faff');rect(0,0,1280,h,grad)
 for(let x=0;x<1280;x+=5){
 let y=h*(.32+.14*Math.sin(x/132)+.05*Math.cos(x/75))
 for(let i=0;i<10;i++)rect(x,y-h*i*.027,5,h*.03,'rgba(74,255,210,'+((10-i)*.032)+')')
 }
 for(let i=0;i<95;i++){let x=rand()*1280,y=rand()*h*.65;rect(x,y,3,3,white);if(i%9===0){rect(x-4,y,11,2,white);rect(x,y-4,2,11,white)}}
 for(let layer=0;layer<2;layer++)for(let x=0;x<1280;x+=6){
 let y=Math.round((h*(.50+.18*layer)+Math.abs(((x+100*layer)%360)-180)*h/900+Math.sin(x/16)*6)/6)*6
 rect(x,y,6,h-y,layer?'#397cc0':'#669ce4')
 rect(x,y,6,6*Math.floor(2+rand()*2+3*Math.sin(x/32)**2),layer?'#b2e1ff':'#edfaff')
 }
 for(let i=0;i<65;i++)pine(rand()*1280,h+10,(home?3:1)+rand()*(home?7:3))
 rect(0,h-8,1280,26,white)
}
function rink(){
 rect(0,112,FIELD.width,608,'#8cc8ef');rect(0,124,FIELD.width,565,navy)
 rect(12,128,FIELD.width-24,552,white);rect(36,136,FIELD.width-72,530,'#cef3ff')
 seed=15
 for(let i=0;i<500;i++){
 let x=rand()*(FIELD.width-110)+38,y=rand()*510+146
 for(let j=0;j<3;j++)rect(x+6*j,y-j*2,7,2,i%3?'#efffff':'#b1e7fc')
 }
 for(let x of [460,1076])rect(x-5,136,10,530,'#77bafa')
 rect(764,136,8,530,'#f1849b')
 oval(768,400,125,125,'#72b6ee',6);oval(768,400,14,14,'#72b6ee')
 for(let x of [274,1262])for(let y of [264,536]){
 oval(x,y,78,78,'#ff98a8',4);oval(x,y,11,11,'#fb778a')
 }
 for(let x of [FIELD.goalX,FIELD.width-FIELD.goalX]){
 let c=x===55?blue:red,h=FIELD.goalHalf
 rect(x-2,136,4,530,'#f1849b')
 ctx.save();ctx.translate(x,400);if(x>FIELD.width/2)ctx.scale(-1,1)
 oval(0,0,83,h+6,'#77cbff');rect(-55,-h-10,60,2*h+20,navy);rect(-48,-h,48,2*h,'#597ea9')
 for(let i=-h;i<h;i+=12)rect(-48,i,48,2,white)
 for(let i=-48;i<0;i+=12)rect(i,-h,2,2*h,white)
 for(let y of [-h-12,h])rect(-54,y,68,12,c)
 ctx.restore()
 }
 for(let x=0;x<FIELD.width;x+=64){rect(x,672,60,7,'#c0dafa');rect(x,690,64,8,white)}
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
function player(a,scale=4,show=true){
 let x=Math.round(a.x),y=Math.round(a.y),r=a.i>=teamSize(g),c=r?red:blue
 let colors={'#':navy,b:c,l:r?'#ff9074':'#55ceff',d:r?'#ae2143':'#1844ae',D:navy,s:'#ffce97',w:white,p:'#f38875',' ':'#ffce97'}
 oval(x,y+3,scale*9,scale*2,'#4483b84d')
 ctx.save();ctx.translate(x,y);ctx.scale(a.dx<0?-scale:scale,scale)
 if(a.hit)ctx.rotate(-.38)
 if(a.dash)ctx.rotate(.18)
 sprite.forEach((row,j)=>[...row].forEach((k,i)=>{if(k!==' '||j===9&&i===7)rect(i-8,j-19+(j>16&&Math.abs(a.u)+Math.abs(a.v)>60&&i<8?Math.round(Math.sin(performance.now()/60)):0),1,1,colors[k])}))
 ctx.translate(6,-5);ctx.rotate(a.swing? (a.swing>.11?.9:-.6):-.18)
 rect(-1,-2,2,8,navy);rect(1,4,5,2,navy);rect(2,4,2,1,white);ctx.restore()
 if(!show)return
 rect(x-36,y-111,72,26,c);txt(g.coop?(a.i<2?'P'+(a.i+1):'AI '+(a.i-1)):'COM'+(a.i+1),x,y-91,18)
 if(me===a.i||shared&&a.i===1){
 for(let j=0;j<5;j++)rect(x-15+3*j,y-132+3*j,30-j*6,3,navy)
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(a.dy,a.dx));for(let j=0;j<6;j++)rect(51+j*3,-12+j*2,3,24-j*4,navy);ctx.restore()
 }
 if(a.c!==null||a.cd){rect(x-38,y+17,76,10,navy);rect(x-35,y+20,70*(a.c!==null?power(a.c)/MAX_SHOT:1-a.cd/1.2),4,a.c!==null?yellow:white)}
}
function logo(){
 let font={I:'11111 00100 00100 00100 00100 00100 11111',C:'01111 11000 11000 11000 11000 11000 01111',E:'11111 11000 11000 11110 11000 11000 11111',R:'11110 11001 11001 11110 11100 11010 11001',U:'11001 11001 11001 11001 11001 11001 01110',S:'01111 11000 11000 01110 00011 00011 11110',H:'11001 11001 11001 11111 11001 11001 11001'}
 for(let l of [2,1,0])[...'ICERUSH'].forEach((ch,i)=>font[ch].split(' ').forEach((row,j)=>[...row].forEach((v,k)=>{
 if(v==='1'){let e=l===2?7:l===1?3:0;rect(256+102*i+(i>=3?74:0)+17*k+(6-j)*3-e,92+j*17-e+l*6,17+2*e,17+2*e,l===2?navy:l===1?'#2778cc':i<3?(j<4?white:'#91efff'):(j<4?'#fff47b':'#ffbd39'))}
 })))
}
let bg,prevMode='',prevT=0,last=performance.now(),acc=0
function draw(now){
 let elapsed=Math.min(.2,(now-last)/1000);last=now
 if(online&&!lost&&now-lastSync<180&&!home){acc+=elapsed;while(acc>=1/60){tick(g,g.coop);acc-=1/60}}
 if(!online&&!home){acc+=elapsed;while(acc>=1/60){tick(g,true);acc-=1/60}}
 let p=g.p,a=g.a[me],sec=Math.ceil(g.t)
 if(prevMode!==g.mode){
 if(g.mode==='goal'){tone(660,.5);setTimeout(()=>tone(990,.6),130)}
 if(g.mode==='play'&&me>=0)sendKeys();if(g.mode==='play'||g.mode==='end')tone(1340,.45)
 prevMode=g.mode
 }
 let beep=g.mode==='count'?-Math.ceil(g.wait):sec
 if(beep!==prevT&&(g.mode==='count'||g.mode==='play'&&sec<=10))tone(800,.12)
 prevT=beep
 if(bg?.home!==home){
 sky(home?348:118);if(home){logo();rect(474,244,332,48,navy);txt('1 VS 1    •    2 VS 2',640,278,25);txt('C O D E L A B    /    라 온 제',640,55,18)}
 bg=document.createElement('canvas');bg.width=1280;bg.height=720;bg.home=home;bg.getContext('2d').drawImage($('ice'),0,0)
 }
 ctx.drawImage(bg,0,0)
 if(home){
 ctx.save();ctx.translate(0,255);ctx.scale(1280/FIELD.width,2/3);rink();ctx.restore()
 for(let i=0;i<4;i++)player({...g.a[i],x:[338,176,942,1104][i],y:[505,563,505,563][i]+Math.sin(now/300+i)*3},i%2?5:6,false)
 oval(640,525,22,12,navy);oval(640,520,21,9,'#425079')
 txt('1vs1  ·  2vs2  ·  2인 협동',640,698,18,navy)
 }else{
 let target=clamp((a?.x??FIELD.width/2)*.58+p.x*.42-640,0,FIELD.width-1280)
 cam+=(target-cam)*.11
 ctx.save();ctx.translate(-Math.round(cam),0);rink()
 if(p.o<0)for(let j=4;j>0;j--)oval(p.x-j*p.u*.012,p.y-j*p.v*.012,13-j,9-j,'#418ec744')
 for(let b of [...g.a].sort((a,b)=>a.y-b.y))player(b)
 oval(p.x,p.y,16,11,navy);oval(p.x,p.y-5,15,8,'#384971');rect(p.x-7,p.y-8,12,3,white)
 if(p.o>=0)oval(p.x,p.y,20,16,p.o<teamSize(g)?blue:red,3)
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
 if(end&&online&&window.autoReady)txt('모두 Enter를 누르면 재경기가 시작됩니다',640,553,20,navy)
 if(end){txt(g.names.slice(0,teamSize(g)).join(' · ')+'   '+g.s.join(' : ')+'   '+g.names.slice(teamSize(g)).join(' · '),640,430,26,white,780);txt(g.status||'연습 경기 · 순위 미등록',640,480,20)}
 if(g.mode==='goal')for(let i=0;i<80;i++)rect(i*61%1280,(now*.25+i*131)%720,9,14,[white,yellow,red,blue][i%4])
 }
 }
 for(let i=0;i<105;i++)rect((i*157+now*.018)%1280,(i*91+now*(.035+i%4*.01))%720,i%3+2,i%3+2,'#ffffffbb')
 requestAnimationFrame(draw)
}
function startGame(){
 wake();home=false;g=game();$('solo').hidden=true
 if(shared){g.coop=true;g.names=['P1','P2','폭스 AI','루비 AI']}
 cam=(FIELD.width-1280)/2;keys={};$('start').hidden=true;$('pause').hidden=false;$('pause').textContent='Ⅱ 일시정지'
}
$('start').onclick=startGame
$('pause').hidden=true
$('pause').onclick=()=>{
 if(g.mode==='end')return
 if(g.mode==='paused'){g.mode=g.before;$('pause').textContent='Ⅱ 일시정지'}
 else{g.before=g.mode;g.mode='paused';$('pause').textContent='▶ 계속하기'}
}
function sendKeys(){
 if(shared){
 input(g,0,[Number(!!keys.KeyD)-Number(!!keys.KeyA),Number(!!keys.KeyS)-Number(!!keys.KeyW),!!keys.Space])
 input(g,1,[Number(!!keys.ArrowRight)-Number(!!keys.ArrowLeft),Number(!!keys.ArrowDown)-Number(!!keys.ArrowUp),!!keys.Enter])
 return
 }
 let k=[+(keys.KeyD||keys.ArrowRight||false)-(keys.KeyA||keys.ArrowLeft||0),+(keys.KeyS||keys.ArrowDown||false)-(keys.KeyW||keys.ArrowUp||0),!!keys.Space]
 if(online){if(me>=0&&g.mode==="play"){input(g,me,k);command("key",{k})}}
 else input(g,me,k)
}
for(let type of ['keydown','keyup'])addEventListener(type,e=>{
 if(e.target.closest('button')&&e.code==='Enter'||e.target.closest("form")||e.target.tagName==="INPUT"||e.repeat)return
 let down=type==='keydown'
 if(shared&&e.code==='Enter'&&!home&&g.mode!=='end'){
 e.preventDefault();keys.Enter=down;sendKeys();return
 }
 if(!online)return
 if(down&&e.code==='Enter'){if(online&&me>=0)command('ready');else if(!online&&(home||g.mode==='end'))startGame();return}
 if(down&&e.code==='Escape'&&!online&&!home)$('pause').click()
 if(!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))return
 e.preventDefault();keys[e.code]=down;sendKeys()
})
addEventListener('blur',()=>{keys={};sendKeys();if(!online&&!home&&g.mode==='play')$('pause').click()})
setInterval(()=>{
 if(!online&&!home&&g.mode==='end'){$('solo').hidden=false;$('pause').hidden=true;$('start').hidden=false;$('start').textContent='▶　다시 하기'}
 if(g.mode==='play'&&(me>=0)&&Object.values(keys).some(Boolean))sendKeys()
},150)
requestAnimationFrame(draw)
