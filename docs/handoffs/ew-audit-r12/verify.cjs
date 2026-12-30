const fs=require('node:fs'),assert=require('node:assert/strict');
const report={};
for(const stage of ['1-1','1-2','3-2','4-2','5-2','6-1']){
 const read=(dir,f)=>JSON.parse(fs.readFileSync(dir+stage+'/'+f+'.json'));
 const fields=['stage','room','hero','i','sim','hp','x','z','action','foes','tels','trace'];
 if(!fs.existsSync('new'+stage+'/steps.json')){console.warn('missing',stage);continue}
 const base=read('base','steps'),next=read('new','steps');
 const checks=fields.filter(k=>JSON.stringify(base.map(r=>r[k]))!==JSON.stringify(next.map(r=>r[k])));
 const programs=['base','new'].map((s,i)=>{
   const {version,badShaders,story}=read(s,'program');
   assert.equal(version,'20261230r3'+(7+i));assert.ok(!badShaders && !story);
   const seq=i?next:base;
   assert.equal(seq.length,48);assert.ok(seq.at(-1).sim>seq[0].sim);
   assert.ok(seq.every((v,j)=>v.i===(j+1)*3 && fs.statSync(s+stage+'/'+String(j).padStart(3,'0')+'.png').size>5000));
   return {version,badShaders,story,actions:[...new Set(seq.map(v=>v.action))],triangles:seq.map(r=>r.tris),calls:seq.map(r=>r.draws)};
 });
 console.log(stage,next[0].hero,next[0].room,'differences',checks);
 report[stage]={samples:48,fields,differences:checks,programs,frames:[0,10,20,30,40,47].map(i=>[base[i],next[i]])};
}
if(Object.keys(report).length===6)fs.writeFileSync('play.json',JSON.stringify(report,null,2));
