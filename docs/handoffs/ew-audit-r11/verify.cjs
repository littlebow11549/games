const fs=require('node:fs'),assert=require('node:assert/strict');
const old= require('../ew-audit-r10/pairs.json');
const report={};
for(const [id,last] of Object.entries({'1-2':null,...old})){
 const rec=fs.existsSync('recheck/new'+id+'/steps.json');
 const read=f=>JSON.parse(fs.readFileSync(f));
 const dir=(rec?'recheck/':'')+'new'+id;
 const a=rec?read('recheck/base'+id+'/steps.json'):last.base,b=read(dir+'/steps.json');
 const program=read(dir+'/program.json');
 assert.equal(b.length,48);assert.equal(program.version,'20261230r37');
 assert.ok(program.courts&&!program.story&&!program.badShaders);
 for(const k of ['hero','room','i','x','z','sim','hp','foes','tels','trace'])assert.deepEqual(b.map(o=>o[k]),a.map(o=>o[k]),id+' '+k);
 report[id]={rec,program,frames:[9,24,36,42].map(i=>[a[i],b[i]])};
}
fs.writeFileSync('sample.json',JSON.stringify(report));
