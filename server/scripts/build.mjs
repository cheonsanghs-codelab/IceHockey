import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const dir='../public/'
const get=f=>fs.readFileSync(dir+f,'utf8')
const engine=get('engine.js').split('if(typeof module')[0]
const assets=Object.fromEntries(fs.readdirSync(dir).filter(n=>/\.(js|html)$/.test(n)).map(n=>['/'+n,get(n)]))
assets['/']=assets['/index.html']
assets['/admin']=assets['/admin.html']
assets['/practice']=assets['/practice.html']
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',engine+'\nconst assets='+JSON.stringify(assets)+'\n'+fs.readFileSync('src/server.js','utf8'))
