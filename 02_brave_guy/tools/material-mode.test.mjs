import test from 'node:test';
import assert from 'node:assert/strict';
import {useNewMaterials} from '../js/new-view/material-mode.js';
test('new materials apply to normal play and every evaluation entry without an opt-in',()=>{
 for(const search of ['', '?v=release','?dev=all','?materials=new','?previewStage=all'])assert.equal(useNewMaterials(search),true,search);
});
test('only an explicit URL comparison selects legacy materials; normal play stays new',()=>{
 assert.equal(useNewMaterials('?materials=old'),false);
 assert.equal(useNewMaterials('?dev=all&materials=old'),false);
 assert.equal(useNewMaterials(''),true);
});
