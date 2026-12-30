const fs=require('node:fs'),assert=require('node:assert/strict');
const ids=['2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1'];
const out={};
for(const id of ids){
 if(!fs.existsSync('new'+id+'/steps.json')&&process.argv.includes('--partial'))continue;
 const read=f=>JSON.parse(fs.readFileSync(f));
 const data=['base','new'].map(m=>read(m+id+'/steps.json'));
 const [a,b]=data;
 const program=read('new'+id+'/program.json');
 assert.equal(program.badShaders,0);
 assert.ok(program.courts>0);
 assert.equal(program.story,false);
 const summary=data.map(rows=>{
   assert.equal(rows.length,48);
   assert.ok(rows.every((r,i)=>r.stage===id&&r.i===(i+1)*3&&r.hero===rows[0].hero));
   assert.ok(rows.at(-1).sim>rows[0].sim&&rows.some(r=>r.foes.length>0));
   assert.ok(rows.at(-1).trace.length);
   return {hero:rows[0].hero,room:rows[0].room,skills:rows.at(-1).trace,
    avgTriangles:Math.round(rows.reduce((s,r)=>s+r.tris,0)/rows.length),maxDraws:Math.max(...rows.map(r=>r.draws)),
    clips:[...new Set(rows.map(r=>r.action))]};
 });
 const diffs={};
 for(const k of ['i','sim','x','z','hp','foes','tels','trace','hero','room']){
  const idx=a.flatMap((r,i)=>JSON.stringify(r[k])===JSON.stringify(b[i][k])?[]:[i]);
  if(idx.length)diffs[k]=idx;
 }
 const foeHP=r=>r.foes.map(f=>[f[0],f[3]]);
 const damageMismatch=a.flatMap((r,i)=>JSON.stringify(foeHP(r))===JSON.stringify(foeHP(b[i]))?[]:[i]);
 out[id]={program,summary,diffs,damageMismatch,base:a,new:b};
 console.log(id,summary[0].hero,summary[0].room,program.courts,summary.map(s=>s.avgTriangles),summary.map(s=>s.maxDraws),Object.keys(diffs),damageMismatch.length);
}
if(!process.argv.includes('--partial'))fs.writeFileSync('pairs.json',JSON.stringify(out));
