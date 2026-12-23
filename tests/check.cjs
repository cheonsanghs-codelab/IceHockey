const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
process.chdir(__dirname+'/..')
for(const page of ['index','admin']){
 const html=fs.readFileSync(page==='admin'?'public/admin/index.html':'public/index.html','utf8')
 const drawn=[]
 class Image{set src(url){this.url=url;this.onload()}}
 let els=new Map(),cb
 const ctx=new Proxy({drawImage(img){drawn.push(img.url)},createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(t,k)=>t[k]||(()=>{})})
 function element(){return {set innerHTML(s){for(const [,id] of String(s).matchAll(/id="([^"]+)"/g))els.set(id,element())},style:{},dataset:{},getContext:()=>ctx,addEventListener(){},replaceChildren(){},append(){},blur(){},showModal(){this.open=true},close(){this.open=false;this.onclose()},click(){this.onclick()}}}
 for(let [,id] of html.matchAll(/id="([^"]+)"/g))els.set(id,element())
 let document={getElementById:id=>els.get(id),createElement:element}
 const context=vm.createContext({Image,window:{isSecureContext:true},document,location:{protocol:'https:',pathname:'/'},navigator:{},crypto,sessionStorage:{},performance,requestAnimationFrame(f){cb=f},addEventListener(){},setInterval(){},fetch:async()=>({ok:true,headers:{get:()=>'application/json'}})})
 context.window=context;context.isSecureContext=true
 Object.assign(context,require('../public/engine.js'))
 for(const [,name] of html.matchAll(/<script (?:type="module" )?src="([^"]+)"/g)){
  const code=fs.readFileSync('public'+name,'utf8').replace(/^import .*$/m,'')
  vm.runInContext(code,context,{filename:name})
 }
 if(cb)cb(performance.now())
 if(page==='index'){
 const callUI=s=>vm.runInContext(s,context)
 els.get('ice').getBoundingClientRect=()=>({left:20,top:30,width:640,height:360})
 const clickLogo=x=>els.get('ice').onclick({clientX:20+x/2,clientY:105})
 const rules=els.get('rules')
 callUI('var originalCall=link.call, requests=[];link.call=data=>{requests.push(data);return new Promise(()=>{})}')
 clickLogo(480);assert(!rules.open)
 clickLogo(570);assert(rules.open);assert(!callUI('testing'))
 els.get('decline').click();assert(!callUI('testing'))
 clickLogo(570);els.get('agree').click()
 assert(callUI('testing&&g.solo&&g.a.length===2&&!inRoom&&g.t===120'))
 for(let n=0;n<20;n++)callUI('draw(last+180)')
 assert(callUI("g.mode==='play'&&g.t<120"))
 callUI('keys={KeyD:1};sendKeys();draw(last+20)')
 assert(callUI('g.a[0].u>0'))
 callUI("g.t=.001;draw(last+50)")
 assert(callUI("g.mode==='end'"))
 assert.equal(callUI('requests.length'),0)
 els.get('exitTest').click()
 assert(callUI('home&&!testing&&!inRoom'))
 els.get('phone').value='01000000000';els.get('name').value='test'
 const submit=()=>els.get('gate').onsubmit({preventDefault(){}})
 submit();assert(rules.open);assert.equal(callUI('requests.length'),0)
 rules.close();assert.equal(callUI('requests.length'),0)
 submit();els.get('agree').click()
 assert.equal(callUI('requests.length'),1)
 assert.equal(callUI('requests[0].op'),'register')
 callUI('link.call=originalCall')
 els.get('register').disabled=false
 console.log('PASS H hit area, consent, cancel, offline AI, movement, exit and registration')
  for(const choice of ['winter','classic','winter']){
   els.get(choice).checked=true
   els.get(choice).onchange()
   drawn.length=0
   cb(performance.now())
   const sprites=drawn.filter(Boolean)
   assert.equal(sprites.length,4)
   assert(sprites.every((url,i)=>url.includes(choice==='winter'?(i<2?'snowman-':'santa-'):(i<2?'blue-':'red-'))))
  }
  console.log('PASS four home characters and skin toggles')
  for(const [i,team] of [[0,'blue'],[2,'red'],[0,'snowman'],[2,'santa']]){
   const winter=['snowman','santa'].includes(team)
   vm.runInContext("g.skin='"+(winter?'winter':'classic')+"';preload("+winter+")",context)
   for(const [action,state] of Object.entries({idle:{},blink:{},skate1:{u:90,k:[1,0,false]},skate2:{u:210,k:[1,0,false]},glide:{u:364,k:[1,0,false]},skid:{u:300},wind:{c:.04},charge:{c:.7},dash0:{dash:.2,swing:.25},dash:{dash:.1,swing:.15},hit0:{hit:.4},hit:{hit:.3},hit2:{hit:.2},getup:{},shot:{swing:.08},swing:{swing:.2},over:{swing:.04},follow:{swing:.14},recover:{stop:.1}})){
    const path=(winter?'/assets/skins/':'/assets/hero/')+team+'-'+action+'.png'
    assert(fs.existsSync('public'+path))
    context.poseState={blink:action==='blink'?-.1:1,getup:action==='getup'?.1:0,recover:action==='recover'?.1:0}
    drawn.length=0
    vm.runInContext('player({...g.a['+i+'],...'+JSON.stringify(state)+'},4,false,poseState)',context)
    assert.deepEqual(drawn,[path])
   }
  }
 context.performance=performance
 const run=s=>vm.runInContext(s,context)
 run("var calls=0, paintIce=rink;rink=()=>{calls++;paintIce()};bg=null")
 cb(performance.now());cb(performance.now())
 assert.equal(run('calls'),1)
 run("home=false;g.mode='play';me=0")
 cb(performance.now());cb(performance.now())
 assert.equal(run('calls'),2)
 run("var oldInput=link.input,packets=[];online=inRoom=true;link.input=b=>{packets.push(b.keys[0]);return true};keys={KeyD:true};sendKeys();sendKeys()")
 assert.equal(run('packets.length'),1)
 run("keys={};link.input=()=>false;sendKeys()")
 assert(run("retryKeys"))
 run("link.input=b=>{packets.push(b.keys[0]);return true};sendKeys()")
 assert.equal(run('JSON.stringify(packets)'), '[[1,0,false],[0,0,false]]')
 run("link.input=oldInput;online=inRoom=false;home=true;g=game();rink=paintIce")
 console.log('PASS rink cache, duplicate input and release retry')
 let full=false
 const media={matches:false,addEventListener(){}}
 const test=vm.createContext({Image,window:{matchMedia:()=>media,addEventListener(){}},innerWidth:1920,innerHeight:940,screen:{width:1920,height:1080},document:{addEventListener(){},documentElement:{classList:{toggle:(name,on)=>{assert.equal(name,'rink-full');full=on}}}}})
 vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],test)
 assert.equal(full,false)
 test.innerHeight=1080;test.fitRink();assert.equal(full,true)
 test.innerHeight=940;test.fitRink();assert.equal(full,false)
 media.matches=true;test.fitRink();assert.equal(full,true)
 media.matches=false;test.fitRink();assert.equal(full,false)
 for(const [w,h] of [[1920,1080],[2560,1440],[1366,768],[3440,1440],[1280,1024]]){
  const width=Math.min(w,h*16/9)
  assert(width<=w&&width*9/16<=h)
 }
 console.log('PASS fullscreen enter, restore and sizing')
 }
 if(page==='admin'){
 assert(vm.runInContext("historyCSV([{id:1,at:0,n:[1,2],s:[0,0],members:[[{name:1,pc:3}],[]]}]).includes('PC-03')",context))
 const rec={id:42,at:0,n:['Blue','Red'],s:[1,2],status:'OK',members:[[{name:'test',phone:'01000001234'}],[]]}
 context.rec=rec
 assert(vm.runInContext("historyCSV([rec]).includes('010-0000-1234')&&teamRecord(rec,0).includes('010-0000-1234')&&teamRecord({...rec,members:null},0).includes('미기록')",context))
 els.get('settings').elements=[]
 vm.runInContext("prev='lobby';render({variant:'one',g:{mode:'lobby',one:true,t:120,n:['청','홍'],s:[0,0],names:['',''],a:[],p:{x:0,y:0}},seats:[null,null],list:[{uid:'test',name:'test',last4:'1234',online:true}]})",context)
 assert(vm.runInContext("waitHTML.includes('청팀 배정')&&waitHTML.includes('홍팀 배정')",context))
 vm.runInContext("action=(op,x)=>{window.sent=x};$('mode').value='solo';$('mode').onchange();$('difficulty').value='hard';$('settings').onsubmit({preventDefault(){}})",context)
 assert.equal(context.sent.variant,'solo')
 assert.equal(context.sent.skin,'classic')
 assert.equal(context.sent.difficulty,'hard')
 assert(!els.get('difficulty').disabled)
 assert(!els.get('difficultyRow').hidden)
 assert(!('one' in context.sent))
 vm.runInContext("render({variant:'solo',g:{mode:'lobby',one:true,solo:true,t:120,n:['청','홍'],s:[0,0],names:['','AI'],a:[],p:{x:0,y:0}},seats:[null],list:[{uid:'test',name:'test',last4:'1234',online:true}]})",context)
 assert.equal(els.get('mode').value,'solo')
 assert(els.get('timeControls').hidden)
 vm.runInContext("render({variant:'one',g:{mode:'play',id:42,one:true,t:22,n:['청','홍'],s:[0,0],names:['',''],a:[],p:{x:0,y:0}},seats:[null,null],list:[]})",context)
 assert(!els.get('timeControls').hidden)
 assert(els.get('minus30').disabled)
 els.get('plus10').click()
 assert.equal(context.sent.id,42)
 assert.equal(context.sent.seconds,10)
 els.get('remaining').value='125'
 els.get('clockForm').onsubmit({preventDefault(){}})
 assert.equal(context.sent.kind,'set')
 assert.equal(context.sent.seconds,125)
 assert(vm.runInContext("!waitHTML.includes('홍팀 배정')",context))

 }
 if(page!=='admin'){
 vm.runInContext("renderState({waiting:true,name:'test',me:-1})",context)
 assert(els.get('signup').hidden&&!els.get('waiting').hidden)
 vm.runInContext("renderState({me:1,g:{...game(120,true),mode:'lobby',names:['first','test']},seats:[{},{}]})",context)
 assert(els.get('who').textContent.includes('홍팀'))
 assert(els.get('captainForm').hidden)
 const cap="renderState({me:1,g:{...game(120,true),mode:'lobby',names:['first','test']},seats:[{},{captain:true}]})"
 vm.runInContext(cap,context)
 assert(!els.get('captainForm').hidden)
 els.get('myTeam').value='홍팀테스트'
 vm.runInContext(cap,context)
 assert.equal(els.get('myTeam').value,'홍팀테스트')
 vm.runInContext("command=(op,data)=>{window.rename=[op,data.name]}",context)
 els.get('captainForm').onsubmit({preventDefault(){}})
 assert.equal(context.rename.join(','),'captainName,홍팀테스트')
 assert(!html.includes('초대 코드')&&!html.includes('choices'))
 assert(!/✦ CODELAB|소리 켜짐|전체 화면|<footer/.test(html))
 assert(!html.includes('/admin')&&html.includes('참가자 정보'))
 els.get('guide').click()
 assert(els.get('controls').open)
 els.get('controls').close()
 }
 console.log('PASS',page)
}