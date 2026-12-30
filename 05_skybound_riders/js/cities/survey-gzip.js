// One short-lived module worker per legacy Safari launch. Only fixed,
// same-origin game assets are passed in, never user-supplied archives.
import {gunzipSync} from '../../vendor/fflate/gunzip.js?v=0.8.4';

const maxPacked=8*1024*1024;
const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);
  return c;
});

async function unpack(url,index){
  const response=await fetch(url);
  if(!response.ok)throw Error('Map data unavailable '+response.status);
  if(Number(response.headers.get('content-length'))>maxPacked)throw Error('Oversized survey file');
  const raw=await response.arrayBuffer();
  if(raw.byteLength<18||raw.byteLength>maxPacked)throw Error('Invalid survey file size');
  // Check ISIZE before fflate allocates output. The variable building/road
  // table follows a fixed pair of 4096² layers and currently fits in 35 MiB.
  const tail=new DataView(raw,raw.byteLength-8),size=tail.getUint32(4,true);
  const valid=index===0 ? size>=16+2*4096*4096&&size<=36*1024*1024 :
    size===(index===1?8+1025*1025*2:4096*4096);
  if(!valid)throw Error('Invalid survey expansion size');
  const bytes=gunzipSync(new Uint8Array(raw));
  if(bytes.length!==size)throw Error('Incomplete survey layer');
  // fflate does not validate GZIP checksums. Keep corrupt files out of
  // the simulation, including path rasters that lack a separate header.
  let crc=-1;
  for(let i=0;i<size;i++)crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
  if((~crc>>>0)!==tail.getUint32(0,true))throw Error('Survey checksum mismatch');
  return bytes.buffer;
}

self.onmessage=async({data:urls})=>{
  try{
    const layers=await Promise.all(urls.map(unpack));
    self.postMessage({layers},layers);
  }catch(error){
    self.postMessage({error:error.message||'Map decompression failed'});
  }
};
