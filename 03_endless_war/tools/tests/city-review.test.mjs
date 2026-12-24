import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson } from './helpers.mjs';
import { buildMap } from '../../js/world/dungeon.js';
const { frontage } = await import('../../js/world/city-layer.js');
import { Contact } from '../../js/combat/contact.js';

for (const level of ['1-1','1-2']) test(level+' 新增沿街建物保留門洞、橋面與轉角', () => {
  const map = buildMap(readJson('levels/'+level+'.dungeon.json'));
  const original = JSON.stringify(map);
  const slots = frontage(map, []);
  assert.ok(slots.length > 5);
  for (const [i, slot] of slots.entries()) {
    for (const r of [...map.walk, ...slots.slice(0,i)]) {
      assert.ok(slot.x1<=r.x0 || slot.x0>=r.x1 || slot.z1<=r.z0 || slot.z0>=r.z1,slot.id);
    }
  }
  assert.equal(JSON.stringify(map),original);
});

test('同幀多目標取最重的一次，無效、短時間重複與持續傷害不震不響',()=>{
  const c = new Contact(), calls = [];
  const g = {
    audio:{play:id=>calls.push(id)}, spark:(target,p)=>calls.push([target,p]),
    pres:{clock:0,impact:f=>assert.equal(f.silent,true)}, data:{presentation:{systemic:{crit:{impactFrame:{invert:true}}}}},
    shake:a=>calls.push(a), addHitstop:()=>{}, reduceMotion:false,
  };
  c.add('blank',{}, {},false,0);
  c.add('dot',{}, {quiet:true},false,5);
  assert.equal(c.flush(g),false);
  c.add('a',{}, {},false,1);
  c.add('b',{}, {heavy:true},false,1);
  c.add('c',{}, {},true,1);
  assert.ok(c.flush(g));
  assert.deepEqual(calls,['sfx_brave_heavy',['c','crit'],.43]);
  g.pres.clock=.08;
  c.add('a',{}, {},false,1);
  assert.equal(c.flush(g),false);
  g.pres.clock=.26;
  assert.equal(c.flush(g),false);
  g.reduceMotion=true;
  c.add('d',{}, {},false,1);
  assert.ok(c.flush(g));
  assert.deepEqual(calls.slice(3),['sfx_brave_hit',['d','normal']]);
});

test('迷宮命中沿用勇氣超人原始 WAV',()=>{
  const list=readJson('data/audio-catalog.json').mazeSfx;
  assert.deepEqual(list.map(s=>s.runtimeVariants.length),[3,1,1]);
  for(const s of list) for(const name of s.runtimeVariants) {
    const wav=fs.readFileSync(path.join(ROOT,name));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    const original=path.join(ROOT,'../02_brave_guy/assets/runtime/audio/sfx/brave',path.basename(name));
    if(fs.existsSync(original)) assert.deepEqual(wav,fs.readFileSync(original));
  }
});

test('近戰空揮也有光刃，停擊只推進拖尾，減少動態不建立光刃',async()=>{
  const { Fx }=await import('../../js/combat/fx.js');
  const fx = new Fx({add(){},remove(){}},null,null);
  const h = {x:0,z:0,face:{x:0,z:1},combo:0,color:0xffa540};
  const fist={hitbox:{shape:'cone',r:2,arc:110}};
  const spear={hitbox:{shape:'rect',len:4,w:1.1},heavy:true};
  fx.reduce=()=>true;
  fx.sweep(h,fist);
  assert.equal(fx.items.length,0);
  fx.reduce=()=>false;
  fx.sweep(h,fist);
  fx.sweep({...h,combo:1},fist);
  fx.sweep(h,spear);
  fx.disc(0,0,1);
  const [left,right,pierce,disc]=fx.items;
  assert.equal(left.turn,-right.turn);
  assert.equal(pierce.turn,0);
  assert.equal(pierce.m.material.uniforms.bolt.value,1);
  assert.ok(pierce.life>left.life);
  fx.advanceTrails(.026,true);
  assert.ok(pierce.m.material.uniforms.age.value>0);
  assert.equal(disc.age,0);
  fx.advanceTrails(.4,true);
  assert.deepEqual(fx.items,[disc]);
});

import { letterArt, letterSpot } from '../../js/ui/impact-letter.js';

test('九款戰鬥擬聲字皆有專用筆形，暴擊依出招者換色',()=>{
  const defs = readJson('data/combat/presentation.json').onomatopoeiaSet;
  const strokes = new Set();
  for(const {id} of defs) {
    const svg=letterArt(id);
    assert.match(svg,/<linearGradient /);
    assert.doesNotMatch(svg,/NaN|undefined|<text/);
    strokes.add(svg.match(/<path id="[^"]+" d="([^"]+)"/)[1]);
  }
  assert.equal(strokes.size,9);
  assert.equal(letterArt('ono_unknown'),'');
  assert.match(letterArt('ono_pa','shenting'),/#b326ff/);
  assert.match(letterArt('ono_pa','weiyan'),/#ff2015/);
});

test('橫直向擬聲字避開血條和邊界，沒有餘位時略過',()=>{
  for (const [w,h] of [[390,844],[844,390],[320,568],[568,320]]) {
    const right={top:0,left:w/2,right:w,bottom:h};
    const slot=letterSpot(w,h,.5,.52,[right]);
    assert.ok(slot.x>slot.size/2 && slot.x+slot.size/2<=w/2);
    assert.ok(slot.y>slot.size*.4 && slot.y+slot.size*.4<h);
    assert.equal(letterSpot(w,h,.5,.52,[{...right,left:0}]),null);
  }
});

const THREE=await import('three');
const {shoreRelief,dressFoundations}=await import('../../js/world/city-props.js');

test('五區外緣各有獨立輪廓，收在可走表面和門外，保留導航資料',()=>{
  const profiles=new Set();
  for(const id of ['1-1','1-2','2-1','2-2','6-1']){
    const root=new THREE.Group(),map=buildMap(readJson('levels/'+id+'.dungeon.json'));
    const original=JSON.stringify(map),owned=new Set();
    shoreRelief(root,map,x=>{owned.add(x);return x;});
    assert.equal(root.children.length,2,id);
    profiles.add(root.children[0].geometry.attributes.position.array.join(','));
    const m=new THREE.Matrix4(), bounds=new THREE.Box3();
    for(const b of root.children){
      assert.ok(b.count>map.rooms.length);
      assert.ok(owned.has(b.geometry)&&owned.has(b.material)&&owned.has(b));
      b.geometry.computeBoundingBox();
      for(let i=0;i<b.count;i++){
        b.getMatrixAt(i,m);
        bounds.copy(b.geometry.boundingBox).applyMatrix4(m);
        assert.ok(bounds.max.y<0);
        for(const s of map.walk){
          assert.ok(bounds.min.x>=s.x1 || bounds.max.x<=s.x0 ||
            bounds.min.z>=s.z1 || bounds.max.z<=s.z0,id+' '+i);
        }
      }
    }
    assert.equal(JSON.stringify(map),original);
    for(const x of owned)x.dispose();
  }
  assert.equal(profiles.size,5);
});

test('斷橋兩側各有橋墩，中央留水路，複用原模型時不會污染幾何',()=>{
  const g=new THREE.Group(), box=new THREE.BoxGeometry(4,.4,3);
  const nodes=['Water_surface','WaterCurrent_05','Water_reservoir_bar','Exterior_Substrate_canal_broken_bank_0','Exterior_Substrate_canal_broken_bank_1'];
  for(const name of nodes){const mesh=new THREE.Mesh(box);mesh.name=name;g.add(mesh);}
  const owned=[];
  dressFoundations(g,x=>{owned.push(x);return x;});
  assert.ok(g.children.slice(0,3).every(m=>!m.visible));
  const [left,right]=g.children.slice(3).map(m=>new THREE.Box3().setFromObject(m));
  assert.ok(left.max.x<right.min.x);
  assert.ok(left.min.y<-5 && right.min.y<-5);
  assert.equal(box.attributes.position.count,24);
  for(const x of owned)x.dispose();
  box.dispose();
  for(const mesh of g.children)mesh.material.dispose();
});
