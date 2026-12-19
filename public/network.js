const link=rinkLink(d=>{if(inRoom)renderState(d)},()=>{
 if(inRoom){lost=true;keys={};lastInput='';warning('재접속 중');schedule(350)}
})
let lastInput=''
let lastSync=0,inRoom=false,seq=Date.now()*1000,seat=0,busy=false,timer,queued=[],ready=false,token=sessionStorage.iceToken||crypto.randomUUID(),code=''
sessionStorage.iceToken=token
$('label').textContent='온라인 경기'
$('solo').hidden=true
$('start').hidden=true
$('panel').hidden=true
$('panel').innerHTML='<span id="who"></span><button id="rdy">준비</button><button id="leave">나가기</button>'
function warning(s){$(inRoom?'msg':'warn').textContent=s}
async function request(body){
 return link.call({...body,token,code})
}
let format
function showSeats(d){
 format=d.one?'one':d.count===2?'coop':'duel'
 const size=d.one?1:2
 $('invite').hidden=true;$('pick').hidden=false
 $('type').textContent=d.one?'2인 멀티 (1vs1) · 팀 선택':d.count===2?'청팀 2인 협동 · 홍팀 AI':'4인 멀티 (2vs2) · 팀 선택'
 $('choices').replaceChildren()
 for(let i=0;i<d.count;i++){
 let btn=document.createElement('button')
 btn.type='button';btn.textContent=(i<size?'청':'홍')+'팀 P'+(i%size+1)+(d.names[i]?' · 사용 중':'')
 btn.disabled=!!d.names[i];btn.onclick=()=>{
 seat=i;$('team').hidden=i%size!==0
 for(const b of $('choices').children)b.classList.toggle('chosen',b===btn)
 }
 $('choices').append(btn)
 }
 const free=$('choices').querySelector('button:enabled')
 if(free)free.click();else warning('빈 좌석이 없습니다.')
}
$('gate').onsubmit=async e=>{
 e.preventDefault();wake();warning('')
 code=$('code').value.trim().toUpperCase()
 try{
 if(!$('invite').hidden){
 const d=await request({op:'check'})
 if(d.error)return warning(d.error)
 if(d.g)return enter(d)
 if(d.mode!=='lobby')return warning('현재 경기 종료 후 다음 접수를 기다려 주세요.')
 showSeats(d)
 }else{
 const d=await request({op:'join',format,seat,name:$('name').value,team:$('team').value})
 if(d.error)return warning(d.error)
 enter(d)
 }
 }catch{warning('서버 연결을 확인하세요.')}
}
function enter(d){
 inRoom=online=true;home=false;me=d.me
 sessionStorage.iceSeat='1';$('gate').hidden=true
 renderState(d);schedule(0)
}
function renderState(d){
 if(d.me<0)return exitRoom()
 lastSync=performance.now();lost=false;g=d.g;acc=0;window.autoReady=d.auto
 const lobby=['lobby','end'].includes(g.mode)
 me=d.me
 if(g.mode!=='play')lastInput=''
 ready=d.seats[me].ready
 $('label').textContent=(me<teamSize(g)?'청팀':'홍팀')+' · '+g.names[me]+' · '+(g.one?'2인 멀티 (1vs1)':g.coop?'2인 협동':'4인 멀티 (2vs2)')
 $('panel').hidden=!lobby
 if(lobby){
 $('who').textContent=g.n[Math.floor(me/teamSize(g))]+'  /  '+g.names.slice(0,d.seats.length).map((name,i)=>(name||'대기 중')+(d.seats[i]?.ready?' ✓':'')).join(' · ')+'  ('+d.seats.filter(s=>s?.ready).length+'/'+d.seats.length+')'
 $('rdy').textContent=ready?'준비 취소':g.mode==='end'?'재경기 준비':'준비 (Enter)'
 $('rdy').hidden=!d.auto&&g.mode==='end'
 }
}
function exitRoom(){sessionStorage.removeItem('iceSeat');sessionStorage.removeItem('iceToken');location.replace('./index.html')}
function schedule(ms){clearTimeout(timer);timer=setTimeout(poll,ms)}
function command(op,data={}){
 if(!inRoom)return
 if(op==='key'){
  const signature=JSON.stringify([g.id,data.k])
  if(!lost&&signature!==lastInput&&link.input({op,token,seq:++seq,keys:[data.k],id:g.id}))lastInput=signature
  return
 }
 queued.push({op,ready:!ready,id:g.id})
 if(!busy)schedule(0)
}
$('rdy').onclick=()=>{wake();$('rdy').blur();command('ready')}
$('leave').onclick=()=>command('leave')
async function poll(){
 if(busy||!inRoom)return
 busy=true
 let job=queued.shift()||{op:'poll'},delay=600
 try{
 const d=await request({...job,seq:++seq})
 if(d.error){
 if(d.error.includes('좌석')||d.error.includes('초대'))return exitRoom()
 warning(d.error)
 }else{
 warning('');renderState(d);if(g.mode==='play'){lastInput='';sendKeys()}
 delay=2000
 }
 }catch{lost=true;warning('서버에 다시 연결하는 중입니다.');lastInput=''}
 finally{busy=false;schedule(queued.length?5:delay)}
}
if(sessionStorage.iceSeat)request({op:'poll'}).then(d=>{if(d.g)enter(d);else sessionStorage.removeItem('iceSeat')}).catch(()=>warning('다시 접속하려면 코드를 입력하세요.'))
