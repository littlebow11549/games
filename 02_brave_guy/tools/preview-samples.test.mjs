import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {NEW_MUSIC,previewMusic} from '../js/music-preview.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(root+'assets/manifest.json','utf8'));

test('the earlier soundtrack plays with only the transformed song new, ?music=new and =old switch all, and the shipped list is never edited',()=>{
  const before=JSON.stringify(manifest);
  assert.equal(previewMusic(manifest,'?music=old'),manifest);
  assert.deepEqual(previewMusic(manifest,'').audio,{...manifest.audio,bgm_brave:NEW_MUSIC.bgm_brave});
  const on=previewMusic(manifest,'?music=new');
  for(const [slot,file] of Object.entries(NEW_MUSIC))assert.equal(on.audio[slot],file);
  assert.equal(on.audio.bgm_victory,manifest.audio.bgm_victory);
  assert.equal(JSON.stringify(manifest),before);
});
test('every sample song replaces a real slot and ships as OGG and MP3',()=>{
  for(const [slot,file] of Object.entries(NEW_MUSIC)){
    assert.ok(manifest.audio[slot],slot);assert.notEqual(manifest.audio[slot],file);
    for(const f of[file,file.replace(/\.ogg$/,'.mp3')])assert.ok(existsSync(root+f)&&statSync(root+f).size>5e5,f);
  }
});
test('the vault room is dressed by default, ?tex=old goes back, and its sheets exist',async()=>{
  globalThis.location={search:'?tex=old'};
  const {EYE_THEMES}=await import('../js/new-view/eye-themes.js?plain');
  assert.equal(EYE_THEMES['3-6'].textures,undefined);
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?tex')).EYE_THEMES;
  delete globalThis.location;
  assert.deepEqual(Object.keys(on).filter(k=>on[k].textures),['3-6']);
  const {wall,floor,brass}=on['3-6'].textures;
  for(const f of[wall,floor,brass])assert.ok(existsSync(root+'assets/runtime/stage-art/eye-textures/'+f),f);
});
test('the open-air stages change light and colour only, and never use a warning colour',async()=>{
  const {YARD_LOOKS}=await import('../js/new-view/yard-looks.js');const fs=await import('node:fs');
  assert.deepEqual(Object.keys(YARD_LOOKS).sort(),['1-1','1-3','1-4','2-1','2-2']);
  const allowed=['sky','sceneSwap','night','paving','pavingGain','turf','mood','dusk','lights','backTrees','kerbGain','propGain','windowGlow','lampPower','lampTone','pools','water','cherry','atmo','land','belt']; // land and belt: scenery beyond the wall, without collision
  const red=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return r>200&&g<120&&b<110;};
  for(const [id,l] of Object.entries(YARD_LOOKS)){
    assert.deepEqual(Object.keys(l).filter(k=>!allowed.includes(k)),[],id);
    for(const h of JSON.stringify(l).match(/#[0-9a-f]{6}/g))assert.ok(!red(h),id+' uses a warning colour '+h);
    const sky=l.sky||l.sceneSwap.sky;assert.ok(fs.existsSync(new URL('../assets/runtime/stage-art/scene-art-v2/textures/'+sky+'.webp',import.meta.url)),sky);
  }
});
test('every room but the treasury has its own light, and only light',async()=>{
  const {ROOM_LOOKS}=await import('../js/new-view/room-looks.js');
  assert.deepEqual(Object.keys(ROOM_LOOKS).sort(),['1-0','3-0','3-1','3-2','3-3','3-4','3-5','3-7','4-1']);
  const red=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return r>200&&g<120&&b<110;};
  for(const [id,l] of Object.entries(ROOM_LOOKS)){
    // Light, colour and the painted view: nothing here may move a wall, a prop or the walk.
    assert.deepEqual(Object.keys(l).filter(k=>!['room','floor','around','lamp','sconce','sconceTone','view','painted','panel','panelGain','mood','lights','shell','mark'].includes(k)),[],id);
    assert.deepEqual(Object.keys(l.shell||{}).filter(k=>!['ceilingLight','lamp','view'].includes(k)),[],id);
    assert.deepEqual(Object.keys(l.mark||{}).filter(k=>!['color','trim','glow','pane'].includes(k)),[],id);
    for(const h of JSON.stringify([l.floor,l.around,l.mark]).match(/#[0-9a-f]{6}/g))assert.ok(!red(h),id+' uses a warning colour '+h);
  }
});
test('the golden-hour court is the default and ?atmo=old goes back',async()=>{
  globalThis.location={search:'?atmo=old'};
  const off=(await import('../js/new-view/eye-themes.js?court-off')).EYE_THEMES;
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?court-on')).EYE_THEMES;
  delete globalThis.location;
  assert.equal(off['1-2'].night.authored,undefined);assert.equal(off['1-2'].backTrees,undefined);
  assert.ok(on['1-2'].night.authored.amount>0);assert.ok(on['1-2'].mood.haze>off['1-2'].mood.haze*2);
  // Layout is untouched, and the far trees stand behind the buildings, outside the walk area.
  for(const k of['court','margin','buildings','swap'])assert.deepEqual(on['1-2'][k],off['1-2'][k]);
  assert.ok(on['1-2'].backTrees[1]<-70);
  assert.equal(off['1-2'].dusk,undefined);assert.deepEqual(Object.keys(off).filter(id=>off[id].dusk),[]);
  // The open-air stages share this light; rooms never do. (1-1 has its own builder.)
  const yards=['1-2','1-3','1-4','2-1','2-2'];assert.deepEqual(Object.keys(on).filter(id=>on[id].dusk).sort(),yards);
  for(const id of yards)for(const k of['court','margin','buildings','fence','swap','props','islands','decor','trees','treeGap','treeRoom','treeSize','pond','sunFrom','porch'])assert.deepEqual(on[id][k],off[id][k],id+' '+k);
  // One sun: the disc in the sky, the glare on the houses and the glint on the ground agree.
  assert.deepEqual(on['1-2'].dusk.sun,on['1-2'].night.authored.moon);assert.deepEqual(on['1-2'].dusk.floor.sun,on['1-2'].dusk.sun);
  assert.ok(statSync(`${root}assets/runtime/stage-art/scene-art-v2/textures/${on['1-2'].sceneSwap.sky}.webp`).size<4e5);
  // The sun of the court and the moon of the three night stages; wherever a disc is painted, the glint on the ground answers it.
  const discs=Object.keys(on).filter(id=>on[id].night?.authored).sort();assert.deepEqual(discs,['1-2','1-4','2-1','2-2']);
  for(const id of discs){assert.deepEqual(on[id].dusk.sun,on[id].night.authored.moon,id);assert.deepEqual(on[id].dusk.floor.sun,on[id].dusk.sun,id);}
});
test('the treasury dressing is the default, ?atmo=old goes back, it has no windows and stays light',async()=>{
  globalThis.location={search:'?atmo=old'};
  const off=(await import('../js/new-view/eye-themes.js?hall-off')).EYE_THEMES['3-6'];
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?hall-on')).EYE_THEMES['3-6'];
  delete globalThis.location;
  assert.equal(off.treasury,undefined);assert.ok(on.treasury);assert.ok(on.textures.vault);
  assert.ok(!on.textures.room.bays.includes('window'));
  assert.ok(!/gold-teller|glass-partition/.test(JSON.stringify(on.decor)));
  let total=0;for(const f of['decal_lobby','plants_office'])total+=statSync(`${root}assets/runtime/stage-art/atmo/${f}.webp`).size;
  assert.ok(total<7e5,String(total));
  const T=await import('../vendor/three/three.module.min.js'),vendor=new URL('../vendor/',import.meta.url).href;
  const src=readFileSync(root+'js/new-view/treasury.js','utf8').replaceAll("'../../vendor/","'"+vendor).replace(/^import \{(shared|rng|edgeSpots)\}.*$/gm,'');
  const {buildCounter,buildStrongbox}=await import('data:text/javascript,'+encodeURIComponent(src));
  const map=()=>new T.Texture(),maps={gold:map,green:map,stone:map};
  for(const [make,w,h] of[[buildCounter,2.48,1.42],[buildStrongbox,2.4,1.15]]){
    const {scene}=make(maps),size=new T.Box3().setFromObject(scene).getSize(new T.Vector3());
    assert.ok(Math.abs(size.x-w)<.08&&Math.abs(size.y-h)<.08,`${size.x} x ${size.y}`);
    let triangles=0;scene.traverse(o=>{if(o.isMesh){triangles+=o.geometry.attributes.position.count/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
    assert.ok(triangles<5000,String(triangles));
  }
});
test('the built vault door keeps the size its floor space was planned for',async()=>{
  const T=await import('../vendor/three/three.module.min.js');
  const src=readFileSync(root+'js/new-view/vault-door.js','utf8').replaceAll("'../../vendor/","'"+new URL('../vendor/',import.meta.url).href).replace('brass=calm(brass.image);','');
  const {buildVaultDoor}=await import('data:text/javascript,'+encodeURIComponent(src));
  const {scene}=buildVaultDoor({brass:new T.Texture(),steel:new T.Texture()}),box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3());
  assert.ok(Math.abs(size.x-5.8)<.12&&Math.abs(size.y-5.8)<.12,`${size.x} x ${size.y}`);assert.ok(size.z<=.72,String(size.z));
  let triangles=0;scene.traverse(o=>{if(o.isMesh){triangles+=o.geometry.attributes.position.count/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});
  assert.ok(triangles<12000,String(triangles));
});
test('the approved props are the default, ?props=old goes back, they keep their footprint and stay light',async()=>{
  globalThis.location={search:'?props=old'};
  const off=(await import('../js/new-view/eye-themes.js?props-off')).EYE_THEMES;
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?props-on')).EYE_THEMES;
  delete globalThis.location;
  assert.deepEqual(Object.keys(off).filter(k=>off[k].swap),[]);
  assert.ok(!JSON.stringify(off).includes('eye-props/'));
  // file: width, height, depth, triangle ceiling
  const plan={'village-house':[4.5,5,6.5,8000],'stone-bleachers':[10,2.75,4.6,6000],'court-hoop':[3.4,5.8,1.6,4000],'village-well':[1.1,2.6,1.1,4000],'village-stall':[3.1,2.8,1.9,4000],'lobby-clock':[1.1,3.2,1,5000],'lobby-desk':[3.2,1.1,1.4,5000],
    'assembly-stage':[10,1.5,3.1,6000],'gate-mirror':[2.6,4.4,.7,6000],'ancient-tree':[4,7,4,7000],'office-desk':[2.6,1.35,1.6,3000],bookcase:[2.6,2.5,.7,2500],'forest-arch':[4.2,4.4,1.2,6000],'forest-rock-a':[4.2,2,2.2,2500],'forest-rock-b':[4.2,2,2.2,2500],'forest-rock-c':[4.2,2,2.2,2500],
    kitchenette:[3.1,2,1.1,6000],'meeting-table':[1.24,1.35,2.8,5000],'projection-screen':[4.1,3.4,.3,5000],'message-wall':[7.7,2.8,.43,6000],'executive-desk':[6.6,1.6,2.05,8000],'frosted-bay':[2.1,1.85,1.6,5000],'crystal-ribs':[2.2,3.2,3.8,8000],'obsidian-throne':[5.6,2.8,1.4,8000],elevator:[5.4,3.2,.52,4000],'gold-counter':[5.4,3.5,1.04,6000],'dorm-bed':[1.6,1.33,2.8,5000]};
  const used=new Set([...JSON.stringify(on).matchAll(/eye-props\/([\w-]+)\.glb/g)].map(m=>m[1]));
  assert.deepEqual([...used].sort(),Object.keys(plan).sort());
  for(const name of used){
    const b=readFileSync(`${root}assets/runtime/stage-art/eye-props/${name}.glb`),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()),prims=doc.meshes[0].primitives,[w,h,d,tris]=plan[name];
    const box=prims.map(p=>doc.accessors[p.attributes.POSITION]),lo=[0,1,2].map(i=>Math.min(...box.map(a=>a.min[i]))),hi=[0,1,2].map(i=>Math.max(...box.map(a=>a.max[i])));
    [w,h,d].forEach((v,i)=>assert.ok(Math.abs(hi[i]-lo[i]-v)<=v*.08,name+' axis '+i));
    assert.ok(Math.abs(lo[1])<.11,name);assert.ok(prims.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0)<=tris,name);assert.ok(b.length<=620e3,name);
  }
  // Every swap that names one stage's own fixture must still find it there.
  for(const [id,t] of Object.entries(on))for(const old of Object.keys(t.swap||{})){
    if(/^office-/.test(old))continue;
    const scene=JSON.parse(readFileSync(`${root}assets/runtime/stage-art/cinematic/${id}/scene.json`,'utf8'));
    assert.ok(scene.props.some(p=>p.id===old||p.glb.includes(old)),id+' '+old);
  }
});
test('3-1 ends at the gold counter, the lifts remain for comparison, nothing else differs and it stays light',async()=>{
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?counter-on')).EYE_THEMES;
  globalThis.location={search:'?counter=lift'};
  const off=(await import('../js/new-view/eye-themes.js?counter-off')).EYE_THEMES;
  delete globalThis.location;
  assert.ok(!JSON.stringify(off).includes('gold-counter'));
  const {elevator:a,...restA}=on['3-1'].swap,{elevator:b,...restB}=off['3-1'].swap;
  assert.equal(a.glb,'eye-props/gold-counter.glb');assert.equal(b.glb,'eye-props/elevator.glb');assert.deepEqual(restA,restB);
  for(const id of Object.keys(on)){const plain=(v,swap)=>JSON.parse(JSON.stringify({...v,swap}));assert.deepEqual(plain(on[id],id==='3-1'?0:on[id].swap),plain(off[id],id==='3-1'?0:off[id].swap),id);}
  const f=readFileSync(`${root}assets/runtime/stage-art/eye-props/gold-counter.glb`),doc=JSON.parse(f.subarray(20,20+f.readUInt32LE(12)).toString()),p=doc.meshes[0].primitives[0],box=doc.accessors[p.attributes.POSITION];
  assert.ok(doc.accessors[p.indices].count/3<=6000);assert.ok(f.length<=4e5);assert.ok(Math.abs(box.min[1])<.01);
  // The collision data still names the lifts, so the walk area cannot have changed.
  assert.ok(JSON.parse(readFileSync(`${root}assets/runtime/stage-art/cinematic/3-1/scene.json`,'utf8')).props.some(q=>q.id==='elevator'));
});
test('the night-village layers are the default, ?atmo=old goes back, every sheet ships and keep marks on the paving',async()=>{
  globalThis.location={search:'?atmo=old'};
  const off=(await import('../js/new-view/eye-themes.js?atmo-off')).EYE_THEMES;
  globalThis.location={search:''};
  const on=(await import('../js/new-view/eye-themes.js?atmo-on')).EYE_THEMES;
  delete globalThis.location;
  assert.deepEqual(Object.keys(off).filter(k=>off[k].atmo),[]);assert.deepEqual(Object.keys(on).filter(k=>on[k].atmo),['2-2']);
  let total=0;for(const f of['lamp_pool','mist_ground','haze_smoke','decal_village','medallion_forest'])total+=statSync(`${root}assets/runtime/stage-art/atmo/${f}.webp`).size;
  assert.ok(total<400e3);
  const src=readFileSync(root+'js/new-view/night-atmo.js','utf8'),body=src.match(/export function edgeSpots[\s\S]*?\n}\n/)[0].replace('export ','');
  const edgeSpots=new Function(body+'return edgeSpots;')(),solid=(x,z)=>Math.abs(x)>5||Math.abs(z)>8,ring={points:[{x:-5,y:-8},{x:5,y:-8},{x:5,y:8},{x:-5,y:8}]};
  const inside=edgeSpots([ring],solid,{step:2,inset:.9}),outside=edgeSpots([ring],(x,z)=>!solid(x,z),{step:4,inset:2,clear:.5});
  assert.ok(inside.length>15&&inside.every(([x,z])=>!solid(x,z)));assert.ok(outside.length>8&&outside.every(([x,z])=>solid(x,z)));
});

test('the night look belongs to one stage and leaves the others neutral',()=>{
  const mat=readFileSync(root+'js/new-view/campus-material.js','utf8'),themes=readFileSync(root+'js/new-view/eye-themes.js','utf8');
  assert.match(mat,/lamps:\{value:\[\]\},lampTone:c\('#000000'\)/);assert.match(mat,/paneTone:c\('#ffffff'\)/);
  assert.match(mat,/resetShared=\(\)=>\{setMood\(\);setLamps\(\)/);
  assert.match(themes,/get\('atmo'\)!=='old'\)for\(const \[id,over\] of Object\.entries\(ATMO\)\)/);
  for(const key of ['clouds:true','nightCobble','wet:{'])assert.equal(themes.split(key).length,2,key);
  assert.ok(themes.indexOf('clouds:true')>themes.indexOf('const ATMO='));
});

test('the ancient trees and the new rocks stand on the forest islands, clear of every path',async()=>{
  globalThis.location={search:''};const {EYE_THEMES}=await import('../js/new-view/eye-themes.js?forest-next');delete globalThis.location;
  const walk=readFileSync(root+'assets/runtime/stage-art/routes/2-1/walk.bin'),at=(x,z)=>walk[Math.round((z+63.345)*16)*1168+Math.round((x+36.5)*16)]>0,trees=EYE_THEMES['2-1'].props.filter(p=>p.crown);
  assert.equal(trees.length,2);for(const t of trees)for(let a=0;a<6.28;a+=.2)assert.ok(!at(t.x+Math.cos(a)*t.w/2,t.z+Math.sin(a)*t.d/2),t.id);
});
test('desk banks fill their old footprint exactly and never leave it',async()=>{
  const src=readFileSync(root+'js/new-view/eye-stage.js','utf8'),i=src.indexOf('const bank=p=>{'),j=src.indexOf('\n  };',i)+5,bank=new Function('PI',src.slice(i,j)+'return bank;')(Math.PI);
  for(const [w,d,yaw] of[[8,2.3,0],[2.8,7,0],[2.25,5.1,0],[3.6,5.1,0],[1.1,1.45,Math.PI/2],[2.2,3.5,0]]){
    const list=bank({id:'d',x:3,z:-5,w,d,h:1.5,yaw,unit:[2.6,1.6]});assert.ok(list.length>=1&&list.length<=6);
    let area=0;for(const p of list){area+=p.w*p.d;const c=Math.cos(p.yaw),s=Math.sin(p.yaw);for(const a of[-.5,.5])for(const b of[-.5,.5]){const X=p.x+a*p.w*c+b*p.d*s-3,Z=p.z-a*p.w*s+b*p.d*c+5,C=Math.cos(yaw),S=Math.sin(yaw);assert.ok(Math.abs(X*C-Z*S)<=w/2+1e-6&&Math.abs(X*S+Z*C)<=d/2+1e-6,[w,d].join());}}
    assert.ok(Math.abs(area-w*d)<1e-6);
  }
});

test('the scene check build loads only on request and knows every stage',async()=>{
  const main=readFileSync(`${root}js/main.js`,'utf8'),page=readFileSync(`${root}check.html`,'utf8'),check=readFileSync(`${root}js/scene-check.js`,'utf8');
  assert.match(main,/if \(new URLSearchParams\(location\.search\)\.has\('check'\)\) import\('\.\/scene-check\.js\?v=/);
  assert.equal(main.split('scene-check').length,2);assert.ok(!readFileSync(`${root}play.html`,'utf8').includes('scene-check'));
  assert.match(page,/q\.set\('dev','all'\)/);assert.match(check,/G\.STAGES\.map/);
});
test('walls behind lifts, counters and tall furniture are solid; windows elsewhere stay',async()=>{
  const {backing}=await import('../js/new-view/eye-room.js');
  const rect=[-10,-10,10,10],taken=[];
  const b=backing([{glb:'eye-props/elevator.glb',x:0,z:-9.1,hw:2.7,hd:.3,h:3.2},{glb:'eye-props/kitchenette.glb',x:7,z:2,hw:.55,hd:1.5,h:2},{glb:'eye-props/bookcase.glb',x:-9.4,z:0,hw:.4,hd:1.3,h:2.4},{glb:'eye-props/office-desk.glb',x:0,z:9,hw:1.3,hd:.8,h:1.6},{glb:'eye-props/crystal-ribs.glb',x:5,z:9,hw:1,hd:1,h:3.2}],rect,taken);
  assert.equal(b.North.cores.length,1);assert.ok(b.North.cores[0][2]>=.6&&b.North.cores[0][2]<1.2,'the shaft reaches the lift but not its doors');
  assert.ok(Math.abs(b.East.cores[0][2]-2.47)<.01,'the wall reaches the back of the counter');assert.deepEqual(b.East.plain[0].map(v=>+v.toFixed(2)),[10.05,13.95]);
  assert.equal(b.West.plain.length,1);assert.equal(b.West.cores.length,0);assert.equal(b.South.plain.length,0);assert.equal(taken.length,2);
  // Asked for more than once: a wall with a door or a lift in it leads further inside, so all of it is solid, even when a target picture shows windows.
  for(const glb of['elevator','gold-counter','dorm-gate-frame','built/vault-door']){const w=backing([{glb,x:0,z:-8.4,hw:1.6,hd:.3,h:3}],rect);assert.deepEqual(['North','South','West','East'].map(k=>w[k].inner),[true,false,false,false],glb);}
  assert.deepEqual(backing([{glb:'dorm-gate-frame',x:0,z:-8.4,hw:1.6,hd:.3,h:3}],rect).North.doors,[10],'the arch has a real door behind it');
  // A bookcase in a corner keeps the windows of both walls clear.
  const corner=backing([{glb:'eye-props/bookcase.glb',x:9.5,z:-8.2,hw:.35,hd:1.3,h:2.5}],rect);assert.equal(corner.East.plain.length,1);assert.equal(corner.North.plain.length,1);
});
test('every window and every open horizon has its picture, and the sun stands on one wall only',async()=>{
  const {EYE_THEMES}=await import('../js/new-view/eye-themes.js');const fs=await import('node:fs');
  const src=fs.readFileSync(new URL('../js/new-view/eye-view.js',import.meta.url),'utf8'),at=name=>src.match(new RegExp('\\n  '+name+':\\{([^}]*)\\}'))?.[1];
  const have=f=>fs.existsSync(new URL('../assets/runtime/stage-art/outlook/'+f,import.meta.url));
  for(const [id,t] of Object.entries(EYE_THEMES)){
    const view=t.room?.view||t.land?.view;if(!view||id==='3-6')continue;const o=at(view);assert.ok(o,id+' has no outlook '+view);
    assert.ok(have(o.match(/file:'(\w+)'/)[1]+'.webp'),id+' '+view);if(/open:true/.test(o))assert.ok(have(view+'-sky.png'),view+' mask');
  }
  for(const name of['dormDusk','lateNight','lateSunset'])assert.match(at(name),/sun:true/);
  assert.match(at('street'),/sheet:true/);assert.equal(EYE_THEMES['3-1'].room.view,'street');
});
