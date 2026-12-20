import assert from 'node:assert/strict'
import fs from 'node:fs'
import worker from '../worker.js'
const config=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'))
assert.equal(config.main,'worker.js')
assert.equal(config.assets.binding,'ASSETS')
const env={ASSETS:{fetch(req){
 const path=new URL(req.url).pathname
 const file='public'+path+(path.endsWith('/')?'index.html':'')
 return fs.existsSync(file)?new Response(fs.readFileSync(file)):new Response(null,{status:404})
}}}
const get=path=>worker.fetch(new Request('https://test.invalid'+path),env)
for(const path of ['/admin','/admin.html','/admin/index.html']){
 const res=await get(path)
 assert.equal(res.status,302)
 assert.equal(res.headers.get('location'),'https://test.invalid/admin/')
}
for(const path of ['/','/admin/']){
 const page=await get(path)
 assert.equal(page.status,200)
 const html=await page.text()
 for(const [,src] of html.matchAll(/<script[^>]*src="([^"]+)"/g)){
  assert.equal((await get(new URL(src,'https://test.invalid'+path).pathname)).status,200)
 }
}
for(const path of ['/engine.js','/assets/ui/logo.png','/assets/hero/blue-idle.png','/assets/items/puck.png','/assets/background/rink.png','/assets/audio/goal.wav'])assert.equal((await get(path)).status,200)
for(const path of ['/worker.js','/schema.sql','/wrangler.jsonc','/api/unknown','/rank.js'])assert.equal((await get(path)).status,404)
assert.equal((await get('/ws')).status,403)
console.log('PASS static files, admin redirect, protected server paths')
