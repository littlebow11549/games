import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES} from '../js/story.js';
import {MATERIAL_PROFILES,MATERIAL_STAGES} from '../js/new-view/material-profiles.js';
import {MATERIAL_ASSET_FILES} from '../js/new-view/surface-detail.js';

test('every campaign stage has a valid authored floor and wall material; none silently inherits forest',()=>{
 assert.deepEqual(new Set(MATERIAL_STAGES),new Set(STAGES.map(s=>s.id)));
 for(const id of MATERIAL_STAGES){const p=MATERIAL_PROFILES[id];assert.ok(MATERIAL_ASSET_FILES[p.floor],id+' floor');assert.ok(MATERIAL_ASSET_FILES[p.wall],id+' wall');assert.ok(p.tile>0&&p.roughness>=0&&p.roughness<=1,id+' physical parameters');}
 assert.notEqual(MATERIAL_PROFILES['1-0'].floor,MATERIAL_PROFILES['2-1'].floor);
 assert.notEqual(MATERIAL_PROFILES['3-6'].floor,MATERIAL_PROFILES['3-0'].floor);
 assert.notEqual(MATERIAL_PROFILES['4-1'].floor,MATERIAL_PROFILES['1-2'].floor);
});
test('every existing water stage opts into animated water',()=>{
 assert.equal(MATERIAL_PROFILES['1-1'].water,true);assert.equal(MATERIAL_PROFILES['2-1'].water,true);
});
