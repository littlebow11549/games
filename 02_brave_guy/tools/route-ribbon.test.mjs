import test from 'node:test';
import assert from 'node:assert/strict';
import * as Three from '../vendor/three/three.module.min.js';
import {routeRibbonPoints,makeRouteRibbon} from '../js/route-ribbon.js';

test('route markers stop before a wall, including tip and half-width clearance',()=>{
  const origin={x:0,z:0}, north={x:0,z:-1}, checks=[];
  const clear=(a,b,r)=>{checks.push({a,b,r});return b.z>-3.5;};
  assert.deepEqual(routeRibbonPoints(origin,north,clear),[{x:0,z:-1.35},{x:0,z:-2.65}]);
  assert.equal(checks.length,3);
  assert(checks.every(c=>c.r>=.62));
  assert.deepEqual(routeRibbonPoints(origin,north,()=>false),[]);
});

test('three stable markers point along the world direction; hiding removes all from render',()=>{
  const scene=new Three.Scene(), ribbon=makeRouteRibbon(Three,scene);
  const g=scene.children[0], direction={x:1,z:0}, points=routeRibbonPoints({x:0,z:0},direction,()=>true);
  assert.equal(g.visible,false);
  ribbon.update({direction,points},0,true);
  assert.equal(g.visible,true);
  assert.equal(g.children.length,3);
  assert.equal(g.children[1].position.x,2.65);
  assert.equal(g.children[0].rotation.y,-Math.PI/2);
  const opacity=g.children[0].children[1].material.opacity;
  ribbon.update({direction,points},1,true);
  assert.equal(g.children[0].children[1].material.opacity,opacity);
  ribbon.update({direction,points},1,false);
  assert.notEqual(g.children[0].children[1].material.opacity,opacity);
  ribbon.update(null,1,false);
  assert.equal(g.visible,false);
});
