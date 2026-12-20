import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'

const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'))
function prepare(sql){
 let q=db.prepare(sql),vals=[]
 return {bind(...v){vals=v;return this},first(){return q.get(...vals)},all(){return {results:q.all(...vals)}},run(){return {meta:q.run(...vals)}}}
}
export const env={ASSETS:{fetch:()=>new Response(null,{status:404})},DB:{prepare,batch:items=>items.map(x=>x.run())},RINK_ADMIN:crypto.randomUUID()}
