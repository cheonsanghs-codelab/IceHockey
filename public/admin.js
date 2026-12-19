let supportsOne=false,lastResult=''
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
async function historyList(){
 const res=await fetch('/api/admin/history',{headers:{authorization:'Bearer '+key}})
 if(!res.ok)return
 records=await res.json()
 $('history').innerHTML=records.length?'<table><tr><th>번호</th><th>청팀</th><th>결과</th><th>홍팀</th><th>기록</th></tr>'+records.map(r=>'<tr><td>'+r.id+'</td><td>'+r.n[0]+'</td><td>'+r.s.join(' : ')+'</td><td>'+r.n[1]+'</td><td>'+r.status+'</td></tr>').join('')+'</table>':'<p>종료된 경기가 없습니다.</p>'
}
function render(d){
 supportsOne=!!d.supportsOne
 const {g,seats}=d,n=seats.filter(s=>s?.online).length,full=n===seats.length,lobby=g.mode==='lobby',end=g.mode==='end',active=!lobby&&!end
 const t=Math.ceil(g.t)
 for(let [k,v] of Object.entries({code:d.code,blue:g.n[0],red:g.n[1],b:g.s[0],r:g.s[1],clock:String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),phase:phase[g.mode],kind:(g.one?'2인 멀티 (1vs1)':g.coop?'청팀 2인 협동':'4인 멀티 (2vs2)')+' · '+(d.rank?'정식':'연습'),state:g.id?'경기 #'+g.id:'대기실',count:n+' / '+seats.length+'명 접속',hint:d.auto?'모두 준비하면 자동 시작합니다. 인원이 차면 준비 전에도 직접 시작할 수 있습니다.':'참가자가 모두 접속하면 운영자가 시작할 수 있습니다.'}))$(k).textContent=v
 map(g)
 let st=g.names.map((v,i)=>'<div><b style="color:'+(i<(g.one?1:2)?'#7bbaff':'#ff8794')+'">P'+(i+1)+'</b>'+(v||'빈 좌석')+'<span>'+(i>=seats.length?'AI':!seats[i]?'대기':!seats[i].online?'연결 끊김':seats[i].ready?'준비 완료':'접속')+'</span>'+(seats[i]&&!active?'<button data-seat="'+i+'">퇴장</button>':'')+'</div>').join('')
 if(st!==seatHTML){$('seats').innerHTML=st;seatHTML=st}
 for(let [k,v] of Object.entries({start:lobby&&full,pause:['count','goal','play'].includes(g.mode),resume:['paused','disconnect'].includes(g.mode)&&full,finish:active,void:active,next:!active}))$(k).disabled=!v
 const config=[g.one,g.coop,d.time,d.rank,d.auto].join()
 if(sig!==config){$('mode').value=g.one?'one':g.coop?'coop':'duel';$('time').value=d.time;$('rank').value=d.rank?'yes':'no';$('auto').value=d.auto?'yes':'no';sig=config}
 const occupied=!lobby||seats.some(Boolean)
 const locked=occupied||d.local
 $('screenMode').textContent=d.local?'로컬 연습':'온라인 경기'
 $('switchScreen').disabled=occupied
 $('switchScreen').textContent=d.local?'온라인 경기로 전환':'로컬 연습으로 전환'
 $('switchScreen').onclick=()=>action('screen',{local:!d.local})
 if(d.local){
  $('kind').textContent='로컬 연습'
  $('hint').textContent='각 PC에서 게임 화면을 새로고침하세요.'
  $('state').textContent='온라인 접수 중지'
 }
 for(const id of ['next','copy','rotate'])$(id).disabled=d.local||id==='next'&&active
 for(let f of $('settings').elements)f.disabled=locked
 $('rank').disabled=locked||$('mode').value==='coop'
 if(!prev||end&&lastResult!==g.status)historyList().catch(()=>msg('기록을 불러오지 못했습니다.'))
 lastResult=g.status;prev=g.mode
}
const link=rinkLink(d=>{if(key)render(d)},()=>{$('status').textContent='재연결 중'})
async function run(){
 if(running||!key)return
 running=true;let job=queue.shift()||{op:'poll'},ms=1100
 try{
 const start=performance.now()
 const d=await link.call({key,...job})
 if(d.status===403){key='';$('loginErr').textContent=d.error;return}
 if(d.error){msg(d.error);return}
 $('auth').hidden=true;$('desk').hidden=$('logout').hidden=false
 $('status').textContent='서버 연결됨 · '+Math.round(performance.now()-start)+' ms'
 if(job.op!=='poll')msg('처리 완료')
 render(d);ms=2500
 }catch(e){$('status').textContent='다시 연결 중';msg(e.message);$('loginErr').textContent=e.message}
 finally{running=false;if(key)timer=setTimeout(run,queue.length?0:ms)}
}
function action(op,extras={}){queue.push({op,...extras});clearTimeout(timer);run()}
$('auth').onsubmit=e=>{e.preventDefault();key=$('pass').value.trim();$('pass').value='';run()}
$('logout').onclick=()=>location.reload()
$('mode').onchange=()=>{$('rank').disabled=$('mode').value==='coop';if($('rank').disabled)$('rank').value='no'}
$('settings').onsubmit=e=>{e.preventDefault();if($('mode').value==='one'&&!supportsOne)return msg('1vs1은 경기 서버 업데이트 후 사용할 수 있습니다.');action('setup',{time:Number($('time').value),one:$('mode').value==='one',coop:$('mode').value==='coop',auto:$('auto').value==='yes',rank:$('rank').value==='yes'})}
for(let op of ['start','pause','resume','rotate','finish','void','next'])$(op).onclick=()=>{
 if(['rotate','finish','void','next'].includes(op)&&!confirm(({rotate:'기존 초대 코드를 폐기할까요? 접속 중인 선수는 유지됩니다.',finish:'현재 점수로 경기를 종료할까요?',void:'기록을 순위에서 제외하고 종료할까요?',next:'모든 좌석을 비우고 접수를 시작할까요?'})[op]))return
 action(op)
}
$('seats').onclick=e=>{if(e.target.dataset.seat&&confirm('해당 참가자를 퇴장시킬까요?'))action('kick',{i:Number(e.target.dataset.seat)})}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText('ICE RUSH '+location.origin+'/\n초대 코드 '+$('code').textContent);msg('주소와 초대 코드를 복사했습니다.')}catch{msg('초대 코드를 직접 복사해 주세요.')}}
$('export').onclick=async()=>{await historyList();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff경기,종료시각,청팀,청팀득점,홍팀,홍팀득점,상태\n'+records.map(r=>[r.id,new Date(r.at).toISOString(),...r.n.flatMap((n,i)=>["'"+n,r.s[i]]),r.status].join(',')).join('\n')],{type:'text/csv'}));a.download='ice-rush.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
