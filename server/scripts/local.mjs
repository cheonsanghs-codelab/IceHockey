import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import app from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_ice.sql','utf8'))
function prepare(sql){
 let q=db.prepare(sql),vals=[]
 return {bind(...v){vals=v;return this},first(){return q.get(...vals)},all(){return {results:q.all(...vals)}},run(){return {meta:q.run(...vals)}}}
}
export const env={DB:{prepare,batch:items=>items.map(x=>x.run())},RINK_ADMIN:crypto.randomUUID()}
