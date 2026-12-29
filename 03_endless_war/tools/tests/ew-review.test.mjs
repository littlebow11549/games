import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {auditArt} from '../../js/ui/art-audit.js';

const path=key=>new URL('../../'+key,import.meta.url);
const base='review/ew-audit/';
const load=dir=>JSON.parse(readFileSync(path(base+dir+'/catalog.json'),'utf8'));
test('EW audit – original and candidate lookups share permanent IDs and valid paths',()=>{
  const art=load('art'), fx=load('fx'), rows=art.concat(fx);
  assert.equal(new Set(rows.map(i=>i.id)).size,rows.length);
  assert.ok(fx.length>=400);
  for (const row of rows) {
    assert.ok(row.name && row.group && row.role && row.description && row.kind, row.id);
    assert.ok(existsSync(path(row.source)),row.id);
  }
  const shots=art.filter(i=>i.alt);
  assert.equal(shots.length,12);
  for(const shot of shots){
    const id=shot.alt.slice(4,-5);
    assert.equal(auditArt(id,''),null);assert.equal(auditArt(id,'?auditArt=0'),null);
    assert.equal(auditArt(id,'?auditArt=1').split('?')[0],base+shot.alt);
    assert.ok(existsSync(path(base+shot.alt)));
    assert.ok(shot.shipo && shot.risk);
  }
  assert.equal(auditArt('cg13_shell','?auditArt=1'),null);
  assert.equal(auditArt('../other','?auditArt=1'),null);
});
test('EW audit – all chapter plates, HD stills, story videos and combat illustrations are indexed',()=>{
  const files=new Set(load('art').map(i=>i.source));
  for(const dir of ['pic/cg','pic/cg/hd','pic/chapters','pic/strikes','pic/portraits','pic/mirror','video','video/kaiju','video/mirror']){
    const root='assets/runtime/'+dir+'/';
    for(const file of readdirSync(path(root)))if(/\.(webp|png|mp4)$/.test(file))assert.ok(files.has(root+file),file);
  }
});
