const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
process.chdir(__dirname+'/..')
for(const page of ['index','admin']){
 const html=fs.readFileSync('public/'+page+'.html','utf8')
 let els=new Map(),cb
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(t,k)=>t[k]||(()=>{})})
 function element(){return {set innerHTML(s){for(const [,id] of String(s).matchAll(/id="([^"]+)"/g))els.set(id,element())},style:{},dataset:{},getContext:()=>ctx,addEventListener(){},replaceChildren(){},append(){},blur(){},showModal(){this.open=true},close(){this.open=false;this.onclose()},click(){this.onclick()}}}
 for(let [,id] of html.matchAll(/id="([^"]+)"/g))els.set(id,element())
 let document={getElementById:id=>els.get(id),createElement:element}
 const context=vm.createContext({window:{isSecureContext:true},document,location:{protocol:'https:',pathname:'/'},navigator:{},crypto,sessionStorage:{},performance,requestAnimationFrame(f){cb=f},addEventListener(){},setInterval(){},fetch:async()=>({ok:true,headers:{get:()=>'application/json'}})})
 context.window=context;context.isSecureContext=true
 for(const [,name] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync('public/'+name,'utf8'),context,{filename:name})
 if(cb)cb(performance.now())
 if(page==='admin'){
 const rec={id:42,at:0,n:['Blue','Red'],s:[1,2],status:'OK',members:[[{name:'test',phone:'01000001234'}],[]]}
 context.rec=rec
 assert(vm.runInContext("historyCSV([rec]).includes('010-0000-1234')&&teamRecord(rec,0).includes('010-0000-1234')&&teamRecord({...rec,members:null},0).includes('미기록')",context))
 els.get('settings').elements=[]
 vm.runInContext("prev='lobby';render({variant:'one',g:{mode:'lobby',one:true,t:120,n:['청','홍'],s:[0,0],names:['',''],a:[],p:{x:0,y:0}},seats:[null,null],list:[{uid:'test',name:'test',last4:'1234',online:true}]})",context)
 assert(vm.runInContext("waitHTML.includes('청팀 배정')&&waitHTML.includes('홍팀 배정')",context))
 vm.runInContext("action=(op,x)=>{window.sent=x};$('mode').value='solo';$('mode').onchange();$('settings').onsubmit({preventDefault(){}})",context)
 assert.equal(context.sent.variant,'solo')
 assert(!('one' in context.sent))
 vm.runInContext("render({variant:'solo',g:{mode:'lobby',one:true,solo:true,t:120,n:['청','홍'],s:[0,0],names:['','AI'],a:[],p:{x:0,y:0}},seats:[null],list:[{uid:'test',name:'test',last4:'1234',online:true}]})",context)
 assert.equal(els.get('mode').value,'solo')
 assert(vm.runInContext("!waitHTML.includes('홍팀 배정')",context))

 }
 if(page!=='admin'){
 vm.runInContext("renderState({waiting:true,name:'test',me:-1})",context)
 assert(els.get('signup').hidden&&!els.get('waiting').hidden)
 vm.runInContext("renderState({me:1,g:{...game(120,true),mode:'lobby',names:['first','test']},seats:[{},{}]})",context)
 assert(els.get('who').textContent.includes('홍팀'))
 assert(!html.includes('초대 코드')&&!html.includes('choices'))
 assert(!/✦ CODELAB|소리 켜짐|전체 화면|<footer/.test(html))
 assert(!html.includes('/admin')&&html.includes('참가자 정보'))
 els.get('guide').click()
 assert(els.get('controls').open)
 els.get('controls').close()
 }
 console.log('PASS',page)
}