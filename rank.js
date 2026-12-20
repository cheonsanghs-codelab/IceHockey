// Public standings expose only team names, scores and match IDs.
export function standings(rows){
 let list=rows.filter(m=>m.rank).flatMap(m=>m.n.map((teamName,i)=>({matchId:m.id,teamName,color:i?'red':'blue',goals:m.s[i],against:m.s[1-i]}))).sort((a,b)=>b.goals-a.goals||a.against-b.against)
 list.forEach((a,i)=>{let b=list[i-1];a.rank=b&&a.goals===b.goals&&a.against===b.against?b.rank:i+1})
 return list
}
