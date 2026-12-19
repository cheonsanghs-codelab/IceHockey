const link=rinkLink(d=>{if(inRoom)renderState(d)},()=>{
 if(inRoom){lost=true;keys={};lastInput='';warning('재접속 중');schedule(350)}
})
let lastInput=''
let lastSync=0,inRoom=false,seq=Date.now()*1000,busy=false,timer,queued=[],ready=false,token=sessionStorage.iceToken||crypto.randomUUID()
sessionStorage.iceToken=token
$('panel').hidden=true
$('panel').innerHTML='<span id="who"></span><button id="rdy">준비</button><button id="leave">나가기</button>'
function warning(s){$(online?'msg':'warn').textContent=s}
async function request(body){
 return link.call({...body,token})
}
$('gate').onsubmit=async e=>{
 e.preventDefault()
 if(inRoom||$('register').disabled)return
 const phone=$('phone').value.replace(/[ -]/g,'')
 if(!/^01[016789]\d{7,8}$/.test(phone))return warning('휴대전화 번호를 확인하세요.')
 $('register').disabled=true;warning('')
 try{
 const d=await request({op:'register',name:$('name').value,phone})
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
function renderState(d){
 if(d.waiting){
  if(online){g=game();keys={};lastInput=''}
  online=false;home=true;me=-1;lost=false
  $('gate').hidden=false;$('signup').hidden=true;$('waiting').hidden=false
  $('waitingName').textContent=d.name+' · 배정 대기 중'
  $('panel').hidden=true
  return
 }
 if(d.me<0)return exitRoom()
 if(!online)document.activeElement?.blur()
 online=true;home=false;$('gate').hidden=true
 lastSync=performance.now();lost=false;g=d.g;acc=0;window.autoReady=d.auto
 const lobby=['lobby','end'].includes(g.mode)
 me=d.me
 if(g.mode!=='play')lastInput=''
 ready=d.seats[me].ready
 $('panel').hidden=!lobby
 if(lobby){
 $('who').textContent=g.solo?'싱글플레이 1vs1　'+g.names[0]+' vs '+g.names[1]:(me<teamSize(g)?'청팀':'홍팀')+' · '+g.names[me]+'  /  '+g.names.slice(0,d.seats.length).map((name,i)=>(name||'대기 중')+(d.seats[i]?.ready?' ✓':'')).join(' · ')+'  ('+d.seats.filter(s=>s?.ready).length+'/'+d.seats.length+')'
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
$('rdy').onclick=()=>{$('rdy').blur();command('ready')}
$('leave').onclick=()=>command('leave')
async function poll(){
 if(busy||!inRoom)return
 busy=true
 let job=queued.shift()||{op:'poll'},delay=600
 try{
 const d=await request({...job,seq:++seq})
 if(d.error){
 if(d.error.includes('해제'))return exitRoom()
 warning(d.error)
 }else{
 warning('');renderState(d);if(g.mode==='play'){lastInput='';sendKeys()}
 delay=2000
 }
 }catch{lost=true;warning('서버에 다시 연결하는 중입니다.');lastInput=''}
 finally{busy=false;schedule(queued.length?5:delay)}
}
if(sessionStorage.iceSeat)request({op:'poll'}).then(d=>{if(d.g||d.waiting)enter(d);else sessionStorage.removeItem('iceSeat')}).catch(()=>warning('연결 후 새로고침하세요.'))
