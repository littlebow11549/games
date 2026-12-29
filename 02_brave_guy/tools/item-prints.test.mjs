import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync,statSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const P=await import('../js/item-prints.js');const src=read('js/item-prints.js'),main=read('js/main.js'),own=read('js/item-models-own.js');
const file=n=>new URL(`../assets/runtime/pic/items/own/brave_guy_item_${n}_v1.webp`,import.meta.url);
test('every drawn picture and print is there and light',()=>{const names=[...['angel','nightmare'].flatMap(s=>['toss','bomb','roll','slip','decoy'].map(k=>`own_${s}_${k}`)),...['riceball','chicken','bento','bun','cocoa'].map(k=>'own_food_'+k),...['bingo','jackbox','circusball','ledger','suitcase','giftwrap','mug','chickenbucket','riceball'].map(k=>'print_'+k)];
  assert.equal(names.length,24);for(const n of names){assert.ok(existsSync(file(n)),n);assert.ok(statSync(file(n)).size<40000,n);}});
test('drawn art is on in the game, with the original look as the way back',()=>{assert.match(main,/ITEM_PRINTS = new URLSearchParams\(location\.search\)\.get\('itemprint'\) !== 'old'/);assert.match(main,/prepareItems\(renderer, theme, ITEM_PRINTS \? \(\) => lang : null\)/);assert.match(main,/get\('itemcheck'\) === 'on'\) import\('\.\/item-check\.js/);
  assert.match(read('js/item-models.js'),/loadPrints\(set, language\)\.catch/);assert.equal(P.sheet('bingo'),undefined);assert.equal(P.tongue(),'zh');});
test('every label used on a model has its words in three languages',()=>{const rows=[...src.matchAll(/(\w+|失望|無奈): \[((?:'[^']*'|"[^"]*")(?:, (?:'[^']*'|"[^"]*"))*)\]/g)].filter(m=>!['angel','nightmare','food'].includes(m[1]));
  const words=new Map(rows.map(m=>[m[1],m[2].match(/'[^']*'|"[^"]*"/g)]));assert.ok(words.size>=17);for(const[k,w]of words){assert.equal(w.length,3,k);assert.ok(w.every(x=>x.length>2),k);}
  for(const[,k]of own.matchAll(/say\('(\w+)'\)/g))assert.ok(words.has(k),k);for(let i=0;i<4;i++)assert.ok(words.has('bingo'+i));});
