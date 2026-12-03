import test from 'node:test';
import assert from 'node:assert/strict';
import {CONCEPT_LAYOUTS,CONCEPT_STAGES,conceptRows} from '../js/stage-art/concept-stages.js';

test('concept maze layouts are fully connected with start, exit and boss',()=>{
  for(const [name,rows] of Object.entries({...CONCEPT_LAYOUTS, atelierCourt:conceptRows('1-2',true)})){
    const n=rows.length, cells=[];
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(rows[r][c]!=='#')cells.push([c,r]);
    for(const mark of ['S','E','B'])assert.ok(rows.some(r=>r.includes(mark)),`${name} missing ${mark}`);
    const start=cells.find(([c,r])=>rows[r][c]==='S'), seen=new Set([start.join()]), q=[start];
    while(q.length){const [c,r]=q.pop();for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=c+dc,y=r+dr,k=x+','+y;if(x<0||y<0||x>=n||y>=n||rows[y][x]==='#'||seen.has(k))continue;seen.add(k);q.push([x,y]);}}
    assert.equal(seen.size,cells.length,`${name} has unreachable cells`);
  }
});

test('every concept stage uses a defined maze layout',()=>{
  for(const id of Object.keys(CONCEPT_STAGES))assert.equal(conceptRows(id),CONCEPT_LAYOUTS[CONCEPT_STAGES[id].layout],id);
});

test('the opt-in Atelier campus covers only the four intended school stages',async()=>{
  const { CAMPUS_ATELIER, dressCampusAtelier } = await import('../js/stage-art/campus-atelier.js');
  assert.equal(typeof dressCampusAtelier, 'function');
  assert.deepEqual(Object.keys(CAMPUS_ATELIER), ['1-1','1-2','1-3','1-4']);
  assert.deepEqual(Object.values(CAMPUS_ATELIER).map(o=>o.type),['corridor','court','discipline','gate']);
  for(const [id,profile] of Object.entries(CAMPUS_ATELIER)){
    for(const key of ['layout','rows','spawn','collision','abilities','waves'])assert.equal(Object.hasOwn(profile,key),false,id+':'+key);
    const rows=conceptRows(id);
    assert.equal(rows.length,13);
    assert.equal(rows[1][6],'E');
    assert.equal(rows[6][6],'B');
    assert.equal(rows[10][6],'S');
  }
});

test('Atelier wilds style is limited to 2-1 and 2-2 and leaves the maze tables untouched',async()=>{
  const { ATELIER_STAGES, dressWildsAtelier, paintWildsFloor }=await import('../js/stage-art/wilds-atelier.js');
  assert.deepEqual(Object.keys(ATELIER_STAGES),['2-1','2-2']);
  assert.deepEqual(Object.keys(ATELIER_STAGES).map(id=>CONCEPT_STAGES[id].layout),['ring','pillars']);
  assert.equal(typeof dressWildsAtelier,'function');
  assert.equal(typeof paintWildsFloor,'function');
  for(const [id,params] of Object.entries(ATELIER_STAGES)){
    for(const key of ['layout','rows','spawn','collision','abilities','waves'])assert.equal(Object.hasOwn(params,key),false,id+':'+key);
    assert.deepEqual([conceptRows(id)[1][6],conceptRows(id)[6][6],conceptRows(id)[10][6]],['E','B','S']);
  }
});


test('Atelier court opens the whole playing surface, with obstacles only along the sidelines',()=>{
  const rows=conceptRows('1-2',true);
  for(let r=4;r<=8;r++)for(let c=2;c<=10;c++)assert.notEqual(rows[r][c],'#',`court ${r},${c}`);
  for(const r of [3,9])for(const c of [4,8])assert.equal(rows[r][c],'#');
  for(const [r,mark] of [[1,'E'],[6,'B'],[10,'S']])assert.equal(rows[r][6],mark);
  assert.equal(conceptRows('1-2'),CONCEPT_LAYOUTS.ring);
  for(const id of Object.keys(CONCEPT_STAGES).filter(id=>id!=='1-2'))assert.equal(conceptRows(id,true),conceptRows(id));
});

test('Atelier office and core use nine distinct visual profiles without changing any maze rows',async()=>{
  const {FINALE_ATELIER,dressFinaleAtelier,dressFinaleIsland,paintFinaleFloor}=await import('../js/stage-art/finale-atelier.js');
  const ids=['3-0','3-1','3-2','3-3','3-4','3-5','3-6','3-7','4-1'];
  assert.deepEqual(Object.keys(FINALE_ATELIER),ids);
  assert.equal(new Set(Object.values(FINALE_ATELIER).map(p=>p.mode)).size,9);
  for(const fn of [dressFinaleAtelier,dressFinaleIsland,paintFinaleFloor])assert.equal(typeof fn,'function');
  for(const [id,p] of Object.entries(FINALE_ATELIER)){
    assert.match(p.skyTop,/^#[a-f0-9]{6}$/i);
    assert.ok(p.fogRange[0]<p.fogRange[1]);
    for(const key of ['layout','rows','spawn','collision','abilities','waves'])assert.equal(Object.hasOwn(p,key),false,id+':'+key);
    assert.equal(conceptRows(id,true),conceptRows(id));
  }
});
