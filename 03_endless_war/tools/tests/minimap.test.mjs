import {setDict} from '../../js/core/i18n.js';
import {readJson} from './helpers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMap} from '../../js/world/dungeon.js';
import {Minimap,createProjection,discover,visibleLinks} from '../../js/ui/minimap.js';
const mapOf = (id) => buildMap(JSON.parse(readFileSync(new URL(`../../levels/${id}.dungeon.json`,import.meta.url))));
class Element {
  hidden = false; children = []; attrs = new Map(); listeners = {};
  constructor(tag) {this.tag=tag}
  append(...children) {this.children.push(...children)}
  replaceChildren(...children) {this.children=children}
  setAttribute(name,value) {this.attrs.set(name,value)}
  getAttribute(name) {return this.attrs.get(name)}
  toggleAttribute(name,on) {if(on)this.setAttribute(name,'');else this.attrs.delete(name)}
  addEventListener(event,fn) {this.listeners[event]=fn}
}
const findClass = (el,cl) => [el,...el.children.flatMap(x=>findClass(x,cl))].filter(e=>(e.attrs.get('class')??'').split(' ').includes(cl));
const rootStub=()=>{
  const dock=new Element('hud');
  const doc={documentElement:{lang:'zh-Hant'},createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),createDocumentFragment:()=>new Element('fragment')};
  return {ownerDocument:doc, querySelector:s=>s==='#hud'?dock:null, dock};
};
for(const id of ['1-1','1-2']) {
  test(id+' scale preserves true room and route proportions',()=>{
    const m=mapOf(id), p=createProjection(m);
    for(const r of m.rooms) {
      const [ax,az]=p.point(r.x0,r.z0),[bx,bz]=p.point(r.x1,r.z1);
      assert.ok(ax>=8.99 && bx<=155.01 && az>=8.99 && bz<=96.01);
      assert.ok(Math.abs((bx-ax)/r.w-(bz-az)/r.h)<.001);
    }
  });
  test(id+' fog masks unvisited rooms, stubs have no remote path',()=>{
    const m=mapOf(id), r=m.byId[m.start], visited=new Set();
    assert.equal(discover(m,visited,r.cx,r.cz),r.id);
    assert.deepEqual([...visited],[r.id]);
    const shown=visibleLinks(m,visited,new Set(),null);
    const adjacent=m.links.filter(l=>l.a===r.id||l.b===r.id);
    assert.equal(shown.length,adjacent.length);
    assert.ok(shown.every(l=>l.stub&&l.points.length===2));
    const l=adjacent[0], other=m.byId[l.a===r.id?l.b:l.a];
    discover(m,visited,other.cx,other.cz);
    assert.equal(visibleLinks(m,visited,new Set(),null).filter(l=>!l.stub).length,1);
  });
  test(id+' lock detection follows Stage openLocks without changing stage',()=>{
    const m=mapOf(id); const l=m.links.find(l=>l.lock); assert.ok(l);
    const visited=new Set([l.a,l.b]), unlocked=new Set();
    assert.ok(visibleLinks(m,visited,unlocked,l.a).some(x=>x.barricade===l.lock.at&&x.combat===l.pa));
    unlocked.add(l.i);
    assert.ok(!visibleLinks(m,visited,unlocked,l.a).some(x=>x.barricade===l.lock.at));
  });
}
test('mounted HUD updates only visual state, toggles, localizes, and resets on stage change',()=>{
  setDict(readJson('i18n/zh-Hant.json'));
  const root=rootStub(), hud=new Minimap(root), map=mapOf('1-1'), room=map.byId[map.start], hero={x:room.cx,z:room.cz,face:{x:1,z:0}};
  const stage={id:'1-1',map,rooms:{},openLocks:new Set(),sealed:null};
  const g={stage,phase:'combat',party:{active:hero},paused:false};
  const before=JSON.stringify(stage.map);
  hud.update(g);
  assert.equal(hud.panel.hidden,false);
  assert.equal(hud.title.textContent,'小地圖');
  assert.equal(findClass(root.dock,'ew-mm-room').length,1);
  assert.equal(findClass(root.dock,'ew-mm-current').length,1);
  assert.ok(hud.marker.getAttribute('transform').endsWith('rotate(90.0)'));
  hud.toggle.listeners.click();assert.equal(hud.toggle.getAttribute('aria-expanded'),'true');
  setDict(readJson('i18n/en.json'));
  root.ownerDocument.documentElement.lang='en';hud.update(g);assert.equal(hud.title.textContent,'Minimap');
  g.paused=true;hud.update(g); assert.equal(hud.panel.hidden,true);
  g.paused=false;
  const other=mapOf('1-2');g.stage={...stage,id:'1-2',map:other};Object.assign(hero,{x:-100000,z:-100000});
  hud.update(g);assert.equal(hud.toggle.getAttribute('aria-expanded'),'false');
  assert.deepEqual([...hud.visited],[other.start]);
  assert.equal(JSON.stringify(stage.map),before);
});
