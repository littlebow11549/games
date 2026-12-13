import './register.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { targetCandidates, chooseTarget, preferredTarget, TargetLock } from '../../js/combat/target-lock.js';

const hero = { alive:true, x:0, z:0 };
const f = (x, more={}) => ({ x, z:0, radius:.5, def:{nameZh:'異獸'}, ...more });

test('target cycle orders selectable monsters, skips dead/down/invulnerable/offscreen foes and wraps', () => {
  const near=f(2), mid=f(4), prop=f(1,{def:{isProp:true}}), inv=f(1,{invuln:true}), off=f(4), dead=f(3,{dead:true}), down=f(5,{down:true}), distant=f(22);
  const c=targetCandidates([distant, off, mid, down, prop, inv, dead, near],hero,o=>o!==off);
  assert.deepEqual(c,[near,mid,prop]);
  assert.equal(chooseTarget(c,null),near); assert.equal(chooseTarget(c,near),mid); assert.equal(chooseTarget(c,prop),near);
  assert.equal(chooseTarget([near],near),null);
});

test('explicit target may aim only within the attack’s existing range', () => {
  const far=f(8);
  assert.equal(preferredTarget(far,hero,6),null);
  assert.equal(preferredTarget(far,hero,8),far);
  assert.equal(preferredTarget({...far,dead:true},hero,8),null);
});

test('reticle follows the projected live foe; defeat and reset clear aim and accessibility state', () => {
  const elements=Object.fromEntries(['#ew-target-toggle','#ew-target-name','#ew-target-mark'].map(id=>[id,{
    attrs:{},dataset:{},style:{},getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v;}
  }]));
  const g={root:{querySelector:s=>elements[s]}, stage:{}, foes:[f(4),f(6)],toScreen:(x)=>({sx:x/20,sy:.48})};
  const lock=new TargetLock(g);
  lock.update(hero,true,.02);
  assert.equal(lock.nearest(hero,6),g.foes[0]);
  assert.equal(elements['#ew-target-toggle'].getAttribute('aria-pressed'),'true');
  assert.equal(elements['#ew-target-mark'].style.left,'20.000%');
  lock.update(hero,true,.02); assert.equal(lock.target,g.foes[1]);
  g.foes[1].dead=true; lock.update(hero,false,.02);
  assert.equal(lock.target,null); assert.equal(elements['#ew-target-mark'].hidden,true);
  lock.update(hero,true,.02); lock.reset();
  assert.equal(elements['#ew-target-toggle'].getAttribute('aria-pressed'),'false');
});

test('the overhead arrow follows the live lock and clears on release or death', async () => {
  const { FoeOverlays } = await import('../../js/ui/foe-overlays.js');
  const foes = [0, 0.5].map(x => ({
    def: {}, mesh: { parent: {}, visible: true },
    bar: { getWorldPosition(point) { point.x = x; return point; } },
  }));
  const overlays = Object.assign(Object.create(FoeOverlays.prototype), {
    point: { project() {}, y: 0, z: 0 }, layer: { clientWidth: 390, clientHeight: 700 },
    views: new Map(foes.map(foe => [foe, {
      root: { style: {}, remove() {}, classList: { toggle(key, value) { this[key] = value; } } },
      chips: { wet: { chip: {} }, poison: { chip: {} }, mark: { chip: {} } },
    }])),
  });
  const marked = locked => {
    overlays.draw(foes, { updateMatrixWorld() {} }, locked);
    return foes.filter(foe => overlays.views.get(foe)?.root.classList['is-locked']);
  };
  assert.deepEqual(marked(foes[0]), [foes[0]]);
  assert.deepEqual(marked(foes[1]), [foes[1]]);
  assert.deepEqual(marked(null), []);
  foes[0].dead = true;
  assert.deepEqual(marked(foes[0]), []);
});
