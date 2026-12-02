import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,dirname,resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const walk=dir=>readdirSync(dir).flatMap(name=>{const p=join(dir,name);return statSync(p).isDirectory()?walk(p):p.endsWith('.js')?[p]:[];});

// A module requested under two different ?v= keys is fetched and instantiated twice,
// and the older key can keep serving a stale cached copy.
function collect(){
  const seen=new Map();
  const add=(file,spec)=>{
    if(!/^\.{1,2}\/|^js\//.test(spec))return;
    const [path,query='']=spec.split('?');
    const abs=relative(root,resolve(spec.startsWith('js/')?root:dirname(file),path));
    const version=new URLSearchParams(query).get('v')||'';
    if(!seen.has(abs))seen.set(abs,new Map());
    const versions=seen.get(abs);
    versions.set(version,[...(versions.get(version)||[]),relative(root,file)]);
  };
  for(const file of walk(join(root,'js'))){
    const src=readFileSync(file,'utf8');
    for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)['"]([^'"]+\.js(?:\?[^'"]*)?)['"]/g))add(file,m[1]);
  }
  const html=join(root,'play.html');
  const page=readFileSync(html,'utf8');
  for(const m of page.matchAll(/<link rel="modulepreload" href="(js\/[^"]+)"/g))add(html,m[1]);
  for(const m of page.matchAll(/\.src\s*=\s*'(js\/[^']+\.js[^']*)'/g))add(html,m[1]);
  return seen;
}

test('each game module is requested under a single version key',()=>{
  const conflicts=[...collect()].filter(([,versions])=>versions.size>1)
    .map(([path,versions])=>`${path}: ${[...versions].map(([v,files])=>`${v||'(none)'} ← ${files.join(', ')}`).join(' | ')}`);
  assert.deepEqual(conflicts,[]);
});
