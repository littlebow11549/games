// Offline verification of the candidate ledger, source integrity and frame pairs.
// Usage: node review/ew-audit/scene/verify.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'inventory.js'),'utf8')
  .replace(/^window\.SCENES=/,'').replace(/;\s*$/,''));
const bytes=file=>fs.readFileSync(path.join(__dirname,file));
function dimensions(file){
  const b=bytes(file);
  assert.equal(b.toString('ascii',8,12),'WEBP',file);
  const codec=b.toString('ascii',12,16);
  assert.equal(b.readUInt32LE(4)+8,b.length,file);
  if(codec==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
  if(codec==='VP8L'){
    const dims=b.readUInt32LE(21);
    return [(dims&16383)+1,((dims>>>14)&16383)+1];
  }
  assert.equal(codec,'VP8 ',file);
  return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
}
const group=(items,fn)=>items.reduce((t,i)=>{const k=fn(i);t[k]=(t[k]||0)+1;return t;},{});
const all=data.flatMap(d=>d.items),rooms=data.flatMap(d=>d.rooms);
const tracked=i=>i[6]==='solid'||Boolean(i[7]);
const physical=all.filter(tracked), initial=all.filter(i=>i[12]!=='late');
const deltas=rooms.map(r=>r.light[1]-r.light[0]);
const treatments=group(all,i=>i[11]),roles=group(all.filter(i=>i[7]),i=>i[7]);
assert.equal(initial.filter(i=>i[6]==='solid').length,1405);
assert.equal(initial.filter(i=>i[6]!=='solid').length,756);
assert.equal(all.filter(i=>i[12]==='late').length,8);
assert.equal(all.filter(i=>i[12]==='fallback').length,28);
assert.equal(data.length,11);
assert.equal(rooms.length,122);
assert.equal(Object.keys(roles).length,6);
for(const name of Object.keys(roles))assert.deepEqual(dimensions('../materials/'+name+'.webp'),[1024,1024]);
for(const d of data){
  const scene=JSON.parse(bytes('../../../levels/'+d.id+'.dungeon.json'));
  assert.deepEqual(d.rooms.map(r=>r.id).sort(),scene.rooms.map(r=>r.id).sort(),d.id);
  for(const item of d.items){
    const [name,,,,,,kind,role,,,,treatment,life]=item;
    if (role) assert(['facade','pbr','translucent','treads'].includes(treatment),name);
    if (kind==='actor') assert(!role,name);
    if (tracked(item)) assert(item[3]||role,d.id+': '+name+' lacks independent texture');
    if (life==='late'&&d.id==='3-1')assert(item[13]&&item[3],'missing native map: '+name);
  }
  for(const r of d.rooms){
    const file='frames/'+d.id+'-'+r.id+'-';
    assert(r.drawn.some(i=>d.items[i][7]),file+' lacks any candidate draw');
    assert(r.drawn.every(i=>d.items[i][12]!=='fallback'),file+' contains replaced mesh');
    assert.equal(r.calls[0],r.calls[1],file+' changed draw count');
    assert(r.light.every(v=>v>0&&v<255),file+' invalid exposure');
    assert(Math.abs(r.light[1]-r.light[0])<5,file+' exposure shift');
    for(const i of [0,1,2])assert.deepEqual(dimensions(file+i+'.webp'),i===1?[234,416]:[270,480]);
    assert(!bytes(file+'0.webp').equals(bytes(file+'2.webp')),file+' unchanged compressed frame');
  }
}
const count=fn=>physical.filter(fn).length;
console.log(JSON.stringify({
  stages:data.length,rooms:rooms.length,slots:all.length,tracked:physical.length,
  instances:physical.reduce((n,i)=>n+i[5],0),newMap:count(i=>!i[3]&&i[7]),
  refined:count(i=>i[3]&&i[7]),preserved:count(i=>!i[7]),
  late:count(i=>i[12]==='late'),replaced:count(i=>i[12]==='fallback'),
  other:all.length-physical.length,change:[Math.min(...deltas),Math.max(...deltas)].map(v=>Number(v.toFixed(2))),
  averageChange:Number((deltas.reduce((s,d)=>s+d,0)/deltas.length).toFixed(3)),
  roles,treatments
},null,2));
const hd=fs.readdirSync(path.join(__dirname,'hd')).filter(f=>f.endsWith('.webp'));
assert.equal(hd.length,data.length*2);
for(const scene of data) {
  const pair=hd.filter(file=>file.startsWith(scene.id+'-')).sort();
  assert.equal(pair.length,2,scene.id);
  assert.equal(pair[0].replace(/-0\.webp$/,'-2.webp'),pair[1]);
  for(const file of pair)assert.deepEqual(dimensions('hd/'+file),[720,1280]);
  assert(!bytes('hd/'+pair[0]).equals(bytes('hd/'+pair[1])));
}
