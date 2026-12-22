const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas'),vm=require('node:vm')
process.chdir(__dirname+'/../public')
for(const dir of ['hero','background','items','audio','ui'])fs.mkdirSync('assets/'+dir,{recursive:true})
const source=fs.readFileSync('game.js','utf8').split('// Registration and live game state')[0].replace(/^import .*$/m,'')
function paint(file,w,h,cmd){
 const canvas=createCanvas(w,h)
 const context={...require('../public/engine.js'),window:{},location:{protocol:'file:'},document:{getElementById:id=>id==='ice'?canvas:{},createElement:()=>createCanvas(1280,720)},performance:{now:()=>0},requestAnimationFrame(){},addEventListener(){},setInterval(){}}
 vm.runInNewContext(source+'\n'+cmd,context)
 const folder=({logo:'ui',snowfield:'background',rink:'background',puck:'items'})[file]||'hero'
 if(folder==='hero'&&fs.existsSync('assets/hero/'+file+'.png'))return
 fs.writeFileSync('assets/'+folder+'/'+file+'.png',canvas.toBuffer('image/png'))
}
paint('logo',880,170,'ctx.translate(-200,-75);logo()')
paint('snowfield',1280,350,'sky(348)')
paint('rink',1536,608,'ctx.translate(0,-112);rink()')
paint('puck',40,32,"let p={x:20,y:17};"+source.split('\n').find(x=>x.includes('oval(p.x,p.y,16,11')))
for(let i of [0,2])for(let [action,props] of Object.entries({idle:'',swing:'swing:.2',shot:'swing:.05',dash:'dash:.15',hit:'hit:.4'})){
 paint((i?'red':'blue')+'-'+action,160,128,'player({...g.a['+i+'],x:80,y:105,'+props+'},4,false)')
}
function wave(name,notes){
 const rate=44100,count=Math.ceil(rate*Math.max(...notes.map(([,d,s])=>d+s))),buf=Buffer.alloc(44+count*2)
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8)
 for(let [k,v] of [[16,16],[24,rate],[28,rate*2],[40,count*2]])buf.writeUInt32LE(v,k)
 for(let [k,v] of [[20,1],[22,1],[32,2],[34,16]])buf.writeUInt16LE(v,k)
 buf.write('data',36)
 for(let j=0;j<count;j++){
 let y=0
 for(let [f,d,s] of notes){let t=j/rate-s;if(t>=0&&t<d)y+=(t*f%1<.5?1:-1)*.038*(.0001/.038)**(t/d)}
 buf.writeInt16LE(Math.round(y*32767),44+j*2)
 }
 fs.writeFileSync('assets/audio/'+name+'.wav',buf)
}
wave('goal',[[660,.5,0],[990,.6,.13]])
wave('whistle',[[1340,.45,0]])
wave('countdown',[[800,.12,0]])
wave('toggle',[[720,.08,0]])
