const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
process.chdir(__dirname+'/..')
for(const page of ['practice','index','admin']){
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
 if(page==='practice'){
 vm.runInContext("startGame();g.mode='play';sendKeys()",context);cb(performance.now()+80)
 assert.equal(vm.runInContext('g.a.length',context),4)
 }
 if(page!=='admin'){
 assert(!/✦ CODELAB|소리 켜짐|전체 화면|<footer/.test(html))
 assert(html.includes('href="/admin"'))
 els.get('guide').click()
 assert(els.get('controls').open)
 if(page==='practice')assert.equal(vm.runInContext('g.mode',context),'paused')
 els.get('controls').close()
 if(page==='practice')assert.equal(vm.runInContext('g.mode',context),'play')
 }
 console.log('PASS',page)
}
