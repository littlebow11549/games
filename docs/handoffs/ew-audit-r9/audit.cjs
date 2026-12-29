const fs=require('node:fs'),assert=require('node:assert/strict');
for (const stage of ["1-1","1-2"]){
 const pair=['base','new'].map(mode=>JSON.parse(fs.readFileSync(mode+stage+'/steps.json')));
 const [before,after]=pair;
 const summary=pair.map(rows=>{
   assert.equal(rows.length,72);
   return {triangles:Math.round(rows.reduce((sum,r)=>sum+r.tris,0)/rows.length),
       maxDraws:Math.max(...rows.map(r=>r.draws)),clips:[...new Set(rows.map(r=>r.action))],skills:rows.at(-1).trace};
 });
 const diffs={};
 for(const key of ['i','x','z','sim','hp','foes','tels','trace']){
   diffs[key]=before.flatMap((r,i)=>JSON.stringify(r[key])===JSON.stringify(after[i][key])?[]:[i])
 }
 console.log(stage,summary,diffs);
 fs.writeFileSync(stage+'.json',JSON.stringify({stage,summary,diffs,before,after},null,1));
}
