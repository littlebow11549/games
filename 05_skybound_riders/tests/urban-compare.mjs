// Compare full production-camera replays produced by urban-replay.cjs.
// node tests/urban-compare.mjs /snapshots/base /snapshots/after [--identical]
// The optional switch also requires byte-identical browser PNG files,
// e.g. when checking a culling-only change. Ground paint can have more
// subsegments after terrain fitting; physical slabs and piers cannot.
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
const [before,after,flag]=process.argv.slice(2);
assert(before&&after,'Pass base and candidate replay folders');
const keys=['seed','map','quality','boxes','size','case','position','clock','view',
  'camera','rot','fov','collision','glError'];
const cases=[];
for(const f of readdirSync(before).filter(f=>/^(taipei|tokyo|shanghai|hollywood)-[a-z]+\.json$/.test(f))){
  const file=join(after,f);
  if(!existsSync(file))continue;
  const old=JSON.parse(readFileSync(join(before,f))),next=JSON.parse(readFileSync(file));
  for(const key of keys)assert.deepEqual(next[key],old[key],f+' '+key);
  for(const key of ['decks','piers'])assert.equal(next.roads[key],old.roads[key],f+' '+key);
  assert.equal(next.glError,0,f);
  const img=f.replace(/\.json$/,'.png');
  const exact=readFileSync(join(before,img)).equals(readFileSync(join(after,img)));
  if(flag==='--identical')assert(exact,img);
  cases.push({f,exact,old,next});
}
assert(cases.length,'No matching replays');
const sum=(rows,key)=>rows.reduce((s,r)=>s+r[key],0);
const ms=value=>Number(value.toFixed(2));
function stats(rows){
  function totals(arr){
    const sync=arr.map(r=>r.syncMS).sort((a,b)=>a-b),m=sync.length;
    const pct=p=>ms(sync[Math.ceil(m*p)-1]);
    return {triangles:sum(arr,'triangles'),calls:sum(arr,'calls'),
      textures:[...new Set(arr.map(r=>r.memory.textures))],
      surfacePieces:[...new Set(arr.map(r=>r.roads.surface))],
      singleDrawReadbackMS:{mean:ms(sum(arr,'syncMS')/m),p50:pct(.5),p95:pct(.95),max:pct(1)}};
  }
  const old=totals(rows.map(r=>r.old)),next=totals(rows.map(r=>r.next));
  return {count:rows.length,identical:rows.filter(r=>r.exact).length,old,next,
    triangleDeltaPercent:ms(100*(next.triangles/old.triangles-1)),
    callsDelta:next.calls-old.calls};
}
const report={total:stats(cases),gpu:[...new Set(cases.map(r=>r.next.gpu))],
  note:'Single GL readbacks include CPU contention. These are neither device timings nor FPS.'};
for(const id of new Set(cases.map(r=>r.old.map)))report[id]=stats(cases.filter(r=>r.old.map===id));
console.log(JSON.stringify(report,null,2));
