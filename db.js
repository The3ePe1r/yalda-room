import {DatabaseSync} from 'node:sqlite'
export function local(file){
 const db=new DatabaseSync(file)
 return {batch:q=>q.map(t=>t.run()),prepare(sql){
 let a=[]
 return {bind(...v){a=v;return this},run:()=>({meta:db.prepare(sql).run(...a)}),all:()=>({results:db.prepare(sql).all(...a)}),first:()=>db.prepare(sql).get(...a)}
 }}
}
