let captainSig=''
let clockGame=null
let waitHTML='',namesSig=''
let modeProtocol=false,lastResult=''
const $=id=>document.getElementById(id),phase={lobby:'접수 중',count:'시작 카운트다운',play:'진행 중',paused:'일시정지',disconnect:'재접속 대기',goal:'득점',end:'경기 종료'}
let key='',records=[],prev='',queue=[],running=false,timer,sig='',seatHTML=''
const msg=t=>$('msg').textContent=t
function map(g){
 const c=$('rink').getContext('2d')
 c.fillStyle='#cbeffc';c.fillRect(0,0,768,276)
 function dot(x,y,r,color,line=false){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=c.strokeStyle=color;c.lineWidth=2;line?c.stroke():c.fill()}
 for(let x of [27,230,384,538,741]){c.fillStyle=x===230||x===538?'#77bafa':'#ff99ac';c.fillRect(x-1,0,3,276)}
 dot(384,138,60,'#77bafa',true)
 for(let x of [137,631])for(let y of [70,206]){dot(x,y,34,'#ff9cae',true);dot(x,y,5,'#ff8ca5')}
 for(let x of [0,741]){c.fillStyle=x?'#ee5366':'#226eef';c.fillRect(x,84,27,108)}
 for(let a of g.a){let x=a.x/2,y=a.y/2-62;dot(x,y,17,'#092342');dot(x,y,14,a.i<(g.one?1:2)?'#1664e7':'#e53652');c.fillStyle='#fff';c.font='bold 16px system-ui';c.textAlign='center';c.fillText(a.i+1,x,y+6)}
 dot(g.p.x/2,g.p.y/2-62,9,'white');dot(g.p.x/2,g.p.y/2-62,7,'#0a1932')
}
function difficulty(g){
 return Number.isInteger(g.aiLevel)?' · AI '+['쉬움','보통','어려움'][g.aiLevel]:''
}
function numberText(value){
 return value?value.replace(/^(01\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'):'미기록'
}
const pcLabel=n=>Number.isInteger(n)?'PC-'+String(n).padStart(2,'0'):'미지정'
function teamRecord(r,i){
 const team='<b>'+r.n[i]+'</b>'
 if(!r.members)return team+'<br><small>팀원 미기록</small>'
 if((r.solo||r.coop)&&i===1)return team+'<br><small>AI</small>'
 return team+r.members[i].map(m=>'<div class="member">'+m.name+' · '+pcLabel(m.pc)+'<span>'+numberText(m.phone)+'</span></div>').join('')
}
let historyVersion=0,deleting=false
async function historyList(){
 const version=++historyVersion
 const res=await fetch('/api/admin/history',{headers:{authorization:'Bearer '+key}})
 if(!res.ok)throw Error('기록 조회 실패')
 const latest=await res.json()
 if(version!==historyVersion)return
 records=latest
 $('clearHistory').disabled=!records.length||deleting
 $('history').innerHTML=records.length?'<table><tr><th>경기 결과 및 참가자</th><th>관리</th></tr>'+records.map(r=>'<tr><td><small>'+new Date(r.at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+(r.solo?' · 싱글 1vs1':'')+difficulty(r)+' · '+r.status+'</small><details><summary>'+r.n[0]+'　'+r.s.join(' : ')+'　'+r.n[1]+' · 팀원 보기</summary>'+teamRecord(r,0)+teamRecord(r,1)+'<small>경기 #'+r.id+'</small></details></td><td><button class="danger" data-delete="'+r.id+'">삭제</button></td></tr>').join('')+'</table>':'<p>종료된 경기가 없습니다.</p>'
}
async function removeRecords(record){
 if(deleting||!key)return
 deleting=true
 const notice=$('historyNotice'),auth={authorization:'Bearer '+key}
 $('clearHistory').disabled=true
 $('export').disabled=true
 notice.textContent=''
 let committed=false
 try{
  let body
  if(record){
   const title=record.n[0]+' '+record.s.join(' : ')+' '+record.n[1]
   if(!confirm('경기 #'+record.id+'\n'+title+'\n이 경기의 결과, 팀원 정보와 랭킹을 삭제할까요? 복구할 수 없습니다.'))return
   body={scope:'one',id:record.id}
  }else{
   const summary=await fetch('/api/admin/history?summary',{headers:auth})
   if(!summary.ok)throw Error('전체 기록 수를 확인하지 못했습니다.')
   const {total,latest}=await summary.json()
   if(!total){await historyList();notice.textContent='삭제할 기록이 없습니다.';return}
   const answer=prompt('저장된 경기 '+total+'건의 결과와 팀원 정보, 랭킹을 모두 삭제합니다. 복구할 수 없습니다.\n계속하려면 “전체 초기화”를 입력하세요.')
   if(answer!=='전체 초기화'){notice.textContent='초기화를 취소했습니다.';return}
   body={scope:'all',total,latest,confirm:answer}
  }
  const res=await fetch('/api/admin/history',{method:'DELETE',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const result=await res.json()
  if(!res.ok){
   if(res.status===409)await historyList()
   throw Error(result.error||'운영자 인증을 확인하세요.')
  }
  committed=true
  historyVersion++
  records=[];$('history').replaceChildren()
  await historyList()
  notice.textContent='경기 기록 '+result.deleted+'건을 삭제했습니다.'
 }catch(e){
  notice.textContent=committed?'삭제 완료. 목록을 다시 불러오려면 새로고침하세요.':e.message
 }finally{
  deleting=false
  $('clearHistory').disabled=!records.length
  $('export').disabled=false
 }
}
$('clearHistory').onclick=()=>removeRecords(null)
$('history').onclick=e=>{
 const record=records.find(r=>r.id===Number(e.target.dataset.delete))
 if(record)removeRecords(record)
}
function render(d){
 modeProtocol=['solo','one','coop','duel'].includes(d.variant)
 if(!modeProtocol)msg('서버 버전이 다릅니다. 운영실과 서버를 함께 업데이트하세요.')
 const {g,seats}=d,n=seats.filter(s=>s?.online).length,full=n===seats.length,lobby=g.mode==='lobby',end=g.mode==='end',active=!lobby&&!end
 const t=Math.ceil(g.t)
 for(let [k,v] of Object.entries({blue:g.n[0],red:g.n[1],b:g.s[0],r:g.s[1],clock:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),phase:phase[g.mode],kind:(g.solo?'싱글플레이 (1vs1 · AI)':g.one?'2인 멀티 (1vs1)':g.coop?'청팀 2인 협동':'4인 멀티 (2vs2)')+' · '+(d.rank?'정식':'연습')+difficulty(g),state:g.id?'경기 #'+g.id:'대기실',count:n+' / '+seats.length+'명 접속',hint:g.solo?(d.auto?'청팀 한 명이 준비하면 AI와 경기가 시작됩니다.':'청팀 한 명을 배정한 후 경기 시작을 누르세요.'):d.auto?'모두 준비하면 자동 시작합니다. 인원이 차면 준비 전에도 직접 시작할 수 있습니다.':'참가자가 모두 접속하면 운영자가 시작할 수 있습니다.'}))$(k).textContent=v
 const namesKey=JSON.stringify(g.n)
 if(namesKey!==namesSig){
  $('blueName').value=g.n[0];$('redName').value=g.n[1];namesSig=namesKey
 }
 $('teamNames').hidden=!lobby
 $('captains').hidden=!lobby
 const captains=d.captains||[0,0],pcs=d.pcs||[],size=g.one?1:2
 const stamp=JSON.stringify([captains,pcs,d.variant,d.pcAuto,seats.map(s=>s?.pc)])
 if(lobby&&stamp!==captainSig){
  for(const [side,id] of ['bluePC','redPC'].entries()){
   const select=$(id)
   select.disabled=!!(side&&(g.solo||g.coop))
   select.innerHTML='<option value="0">'+(select.disabled?'AI 팀':'미지정')+'</option>'+pcs.filter(pc=>{
    const pos=seats.findIndex(s=>s?.pc===pc)
    return (pos<0||Math.floor(pos/size)===side)&&(!d.pcAuto||(pc<=seats.length&&Math.floor((pc-1)/size)===side))
   }).map(pc=>'<option value="'+pc+'">'+pcLabel(pc)+'</option>').join('')
   select.value=String(captains[side])
  }
  captainSig=stamp
 }
 map(g)
 const team=i=>i<(g.one?1:2)?'청팀':'홍팀'
 const list=d.list||[]
 $('waitCount').textContent=list.length+'명'
 const html=list.map(x=>'<article><b>'+(x.pc&&captains.includes(x.pc)?(captains[0]===x.pc?'청팀 팀장 · ':'홍팀 팀장 · '):'')+pcLabel(x.pc)+' · '+x.name+'</b> · '+x.last4+' <small>'+(x.online?'접속 중':'연결 끊김')+'</small><nav>'+
 ['청팀','홍팀'].map((label,t)=>{
  const index=seats.findIndex((s,i)=>!s&&team(i)===label)
  if((g.solo||g.coop)&&t)return ''
  return '<button class="'+(t?'red':'blue')+'" data-uid="'+x.uid+'" data-index="'+index+'" '+(!x.online||!lobby||index<0||x.pc&&captains[1-t]===x.pc?'disabled':'')+'>'+label+' 배정</button>'
 }).join('')+'<button data-uid="'+x.uid+'">제외</button></nav></article>').join('')||'<p>배정 대기자가 없습니다.</p>'
 if(html!==waitHTML){$('waitList').innerHTML=html;waitHTML=html}
 let st=g.names.map((v,i)=>'<div><b style="color:'+(team(i)==='청팀'?'#7bbaff':'#ff8794')+'">'+team(i)+'</b>'+(seats[i]?.captain?' ★ 팀장 · ':'')+(v||'빈 자리')+(seats[i]?' · '+pcLabel(seats[i].pc):'')+(seats[i]?.last4?' · '+seats[i].last4:'')+'<span>'+(i>=seats.length?'AI':!seats[i]?'대기':!seats[i].online?'연결 끊김':seats[i].ready?'준비 완료':'접속')+'</span>'+(seats[i]&&!active?'<button data-seat="'+i+'">'+(lobby?'배정 취소':'퇴장')+'</button>':'')+'</div>').join('')
 if(st!==seatHTML){$('seats').innerHTML=st;seatHTML=st}
 for(let [k,v] of Object.entries({start:lobby&&full,pause:['count','goal','play'].includes(g.mode),resume:['paused','disconnect'].includes(g.mode)&&full,finish:active,void:active,next:!active}))$(k).disabled=!v
 const current=active?g.id:null
 if(clockGame!==current)$('remaining').value=''
 clockGame=current
 $('timeControls').hidden=!active
 for(const [id,step] of timeSteps)$(id).disabled=!active||(step<0?g.t+step<=0:g.t>=600)
 $('pcCurrent').textContent=pcLabel(d.thisPC)
 $('pcClear').disabled=!d.thisPC
 const config=[d.pcAuto,d.variant,d.time,d.rank,d.auto,d.difficulty,g.skin].join()
 if(sig!==config){$('pcAuto').value=d.pcAuto?'auto':'manual';$('skin').value=g.skin??'classic';$('difficulty').value=d.difficulty??'random';$('mode').value=d.variant||'';$('time').value=d.time;$('rank').value=d.rank?'yes':'no';$('auto').value=d.auto?'yes':'no';sig=config}
 const occupied=!lobby||seats.some(Boolean)
 const locked=occupied||!modeProtocol
 for(let f of $('settings').elements)f.disabled=locked
 syncSettings(locked)
 if(!prev||end&&lastResult!==g.status)historyList().catch(()=>msg('기록을 불러오지 못했습니다.'))
 lastResult=g.status;prev=g.mode
}
const link=rinkLink(d=>{if(key)render(d)},()=>{$('status').textContent='재연결 중'})
async function run(){
 if(running||!key)return
 running=true;let job=queue.shift()||{op:'poll'},ms=1100
 try{
 const start=performance.now()
 const d=await link.call({key,device:deviceId(),...job})
 if(job.op==='bindPC')$('pcStatus').textContent=d.error||(d.thisPC?pcLabel(d.thisPC)+' 저장 완료 · 참가 전 로그아웃하세요.':'번호가 해제되었습니다.')
 if(d.status===403){key='';$('loginErr').textContent=d.error;return}
 if(d.error){msg(d.error);return}
 $('auth').hidden=true;$('desk').hidden=$('logout').hidden=false
 $('status').textContent='서버 연결됨 · '+Math.round(performance.now()-start)+' ms'
 if(job.op==='setup'){
  sig=''
  if(d.difficulty!==job.difficulty||d.variant!==job.variant||job.variant==='solo'&&(!d.g.solo||d.seats.length!==1||d.g.a.length!==2)){
   msg('선택한 모드와 서버 응답이 다릅니다. 운영실과 서버를 함께 업데이트하세요.')
  }else msg('경기 설정을 적용했습니다.')
 }else if(job.op==='changeTime'){
  msg('남은 시간을 '+Math.ceil(d.g.t)+'초로 변경했습니다.')
 }else if(job.op!=='poll')msg('처리 완료')
 render(d);ms=2500
 }catch(e){$('status').textContent='다시 연결 중';msg(e.message);$('loginErr').textContent=e.message}
 finally{running=false;if(key)timer=setTimeout(run,queue.length?0:ms)}
}
function action(op,extras={}){queue.push({op,...extras});clearTimeout(timer);run()}
const timeSteps=[['minus30',-30],['minus10',-10],['plus10',10],['plus30',30]]
for(const [id,seconds] of timeSteps)$(id).onclick=()=>{
 if(clockGame!==null)action('changeTime',{id:clockGame,kind:'add',seconds})
}
$('clockForm').onsubmit=e=>{
 e.preventDefault()
 const seconds=Number($('remaining').value)
 if(clockGame===null||!Number.isInteger(seconds)||seconds<1||seconds>600)return msg('1~600초로 입력하세요.')
 action('changeTime',{id:clockGame,kind:'set',seconds})
}
function bindPC(pc,replace=false){
 if(!deviceId())return $('pcStatus').textContent='브라우저 저장소를 사용할 수 없습니다.'
 $('pcStatus').textContent='저장 중…'
 action('bindPC',{pc,replace})
}
$('pcForm').onsubmit=e=>{e.preventDefault();bindPC(Number($('pcNumber').value))}
$('pcClear').onclick=()=>{if(confirm('이 브라우저의 PC 번호를 해제할까요?'))bindPC(0)}
$('pcMove').onclick=()=>{
 if(!$('pcForm').reportValidity())return
 const pc=Number($('pcNumber').value)
 if(confirm(pcLabel(pc)+'의 기존 연결을 해제하고 이 브라우저로 이전할까요?'))bindPC(pc,true)
}
$('auth').onsubmit=e=>{e.preventDefault();key=$('pass').value.trim();$('pass').value='';run()}
$('logout').onclick=()=>location.reload()
function syncSettings(locked){
 const ai=['solo','coop'].includes($('mode').value)
 $('difficultyRow').hidden=!ai
 $('difficulty').disabled=locked||!ai
 $('rank').disabled=locked||ai
 if(ai)$('rank').value='no'
}
$('mode').onchange=()=>syncSettings($('mode').disabled)
$('settings').onsubmit=e=>{
 e.preventDefault()
 const variant=$('mode').value
 if(!modeProtocol||!['solo','one','coop','duel'].includes(variant))return msg('운영실과 서버를 함께 업데이트하세요.')
 action('setup',{variant,pcAuto:$('pcAuto').value==='auto',skin:$('skin').value,difficulty:$('difficulty').value,time:Number($('time').value),auto:$('auto').value==='yes',rank:$('rank').value==='yes'})
}
for(let op of ['start','pause','resume','finish','void','next'])$(op).onclick=()=>{
 if(['finish','void','next'].includes(op)&&!confirm(({finish:'현재 점수로 경기를 종료할까요?',void:'기록을 순위에서 제외하고 종료할까요?',next:'배정된 참가자를 내보낼까요? 대기 명단은 유지됩니다.'})[op]))return
 action(op)
}
$('captains').onsubmit=e=>{
 e.preventDefault()
 action('captains',{bluePC:Number($('bluePC').value),redPC:Number($('redPC').value)})
}
$('teamNames').onsubmit=e=>{e.preventDefault();action('names',{blue:$('blueName').value,red:$('redName').value})}
$('waitList').onclick=e=>{
 const {uid,index}=e.target.dataset
 if(!uid)return
 if(index!==undefined)action('assign',{uid,i:Number(index)})
 else if(confirm('대기 명단에서 제외할까요?'))action('remove',{uid})
}
$('seats').onclick=e=>{
 const i=Number(e.target.dataset.seat)
 if(!Number.isInteger(i))return
 if(prev==='lobby')action('unassign',{i})
 else if(confirm('참가자를 퇴장시킬까요?'))action('kick',{i})
}
function historyCSV(rows){
 const header=['경기','종료시각(UTC)','청팀','청팀득점','홍팀','홍팀득점','상태']
 for(const team of ['청팀','홍팀'])for(const i of [1,2])header.push(team+i+' 닉네임',team+i+' 전화번호',team+i+' PC 번호')
 const lines=rows.map(r=>{
  const values=[r.id,new Date(r.at).toISOString(),r.n[0],r.s[0],r.n[1],r.s[1],r.status]
  for(const i of [0,1])for(const j of [0,1]){
   const m=r.members?.[i]?.[j]
   values.push(m?.name??(!r.members?'미기록':(r.coop||r.solo&&j===0)&&i===1?'AI':''),m?numberText(m.phone):'',m?pcLabel(m.pc):'')
  }
  return values
 })
 const quote=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
 return '\ufeff'+[header,...lines].map(row=>row.map(quote).join(',')).join('\r\n')
}
$('export').onclick=async()=>{
 if(!confirm('팀원 닉네임과 전화번호 전체가 포함됩니다. CSV를 저장할까요?'))return
 try{await historyList()}catch{return msg('기록을 불러오지 못해 저장을 취소했습니다.')}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([historyCSV(records)],{type:'text/csv;charset=utf-8'}))
 a.download='IceHockey.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
