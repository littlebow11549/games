// Offline validation of both production paths without a GPU or web server.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {geoLinksFor,loadSurveyLayers} from '../js/cities/geo-field.js';

async function local(url){
  const mode=workerData?.mode;
  if(mode==='slow'){
    parentPort.postMessage('fetching');
    return new Promise(()=>{});
  }
  if(mode==='missing')return new Response(null,{status:503});
  const raw=await readFile(new URL(url));
  if(mode==='corrupt')raw[raw.length-8]^=32;
  if(mode==='oversized')raw.writeUInt32LE(0xffffffff,raw.length-4);
  if(mode==='truncated')return new Response(raw.subarray(0,12));
  return new Response(raw);
}
globalThis.fetch=local;
if(!isMainThread){
  // Run the actual browser worker including its transfer list, in a Node thread.
  globalThis.self={postMessage:(value,list)=>parentPort.postMessage(value,list)};
  await import(workerData.module);
  parentPort.on('message',data=>self.onmessage({data}));
}else{
  let started=0,terminated=0,mode='ok',onFetch;
  globalThis.Worker=class{
    constructor(url,options){
      assert.equal(options.type,'module');
      started++;
      this.thread=new Worker(new URL(import.meta.url),{workerData:{mode,module:url.href}});
      this.thread.on('message',data=>data==='fetching'?onFetch():this.onmessage({data}));
      this.thread.on('error',e=>this.onerror(e));
    }
    postMessage(data){this.thread.postMessage(data)}
    terminate(){terminated++;this.thread.terminate()}
  };
  const cities=['taipei','shanghai','tokyo','hollywood'];
  for(const path of ['native','fallback']){
    if(path==='fallback')globalThis.DecompressionStream=undefined;
    for(const id of cities){
      const layers=await loadSurveyLayers(id);
      const files=Object.values(geoLinksFor(id));
      assert.equal(layers.length,3);
      for(const [i,file] of files.entries()){
        const expected=gunzipSync(await readFile(file));
        assert(Buffer.from(layers[i]).equals(expected),path+' mismatch '+file);
      }
      assert.equal(started,terminated);
      console.log(path,id,'identical bytes',layers.map(b=>b.byteLength));
    }
    assert.equal(started,path==='native'?0:4);
  }
  for(const [failure,error] of [['missing',/503/],['oversized',/expansion size/],
    ['truncated',/survey file size/],['corrupt',/checksum/]]){
    mode=failure;
    await assert.rejects(loadSurveyLayers('taipei'),error);
    assert.equal(started,terminated);
  }
  const cancel=new AbortController(),before=started;
  cancel.abort();
  await assert.rejects(loadSurveyLayers('taipei',cancel.signal),{name:'AbortError'});
  assert.equal(started,before);
  mode='slow';
  const during=new AbortController();
  onFetch=()=>during.abort();
  await assert.rejects(loadSurveyLayers('taipei',during.signal),{name:'AbortError'});
  assert.equal(started,terminated);
  console.log('HTTP failure, output cap, truncation, CRC, pre-abort, in-flight cancel passed;',terminated,'workers closed.');
}
