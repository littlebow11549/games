import assert from 'node:assert/strict';
import {createPictureFilm} from '../js/picture-film.js';

import {readFileSync} from 'node:fs';
import {assetPath} from '../js/asset-paths.js';
// Independent reference points from the first-edition horizontal separators.
const ranges={
  awakening_armor_a:[[0,508],[515,472],[994,542]],
  awakening_armor_b:[[0,435],[446,478],[935,601]],
  incubus_firststrike:[[0,508],[514,506],[1024,512]],
};
const atlas={};
const sizes=new Map();
for(const key of ['awakening_armor_a','awakening_armor_b','incubus_firststrike']){
  // These three films use the original three-panel sheets. Each panel must
  // stay inside its row for both the blurred background and foreground.
  const url=assetPath(`assets/runtime/pic/cinematics/${key}.webp`);
  const sheet=readFileSync(new URL('../'+url,import.meta.url));
  assert.equal(sheet.toString('ascii',12,16),'VP8 ');
  const size=[26,28].map(offset=>sheet.readUInt16LE(offset)&0x3fff);
  assert.deepEqual(size,[1024,1536]);
  atlas[key]=Array(3).fill(url);
  sizes.set(url,size);
}
const calls=[];
const ctx=new Proxy({}, {get:(target,key)=>target[key]??((...args)=>{
  if(key==='drawImage'||key==='rect'||key==='strokeRect')calls.push([key,...args]);
})});
globalThis.document={createElement:()=>({setAttribute(){},getContext:()=>ctx})};
globalThis.Image=class {
  set src(url){this.url=url;[this.width,this.height]=sizes.get(url);this.naturalWidth=this.width;}
  async decode(){}
};
const header={offsetTop:20,offsetHeight:42},caption={offsetTop:0};
const root={prepend(){},dataset:{},querySelector:sel=>sel==='.cinema-top'?header:caption};
const film=createPictureFilm(root);
await film.prepare(Object.keys(atlas));
for(const [w,h] of [[320,568],[390,844],[844,390],[1280,720]]){
  Object.assign(globalThis,{innerWidth:w,innerHeight:h,devicePixelRatio:2});
  caption.offsetTop=Math.round(h*(h<=450?.68:.73));
  for(const reduced of [false,true]){
    for(const [file,rows] of Object.entries(atlas)){
      for(const [row,url] of rows.entries()){
        const [sw]=sizes.get(url),[sy,sh]=ranges[file][row];
        calls.length=0;
        film.start();
        film.render([{file,row}],10.92,{reduced,impact:1,zoom:1.08});
        const draws=calls.filter(([key])=>key==='drawImage');
        assert.equal(draws.length,2);
        for(const [,image,...drawing] of draws){
          assert.equal(image.url,url);
          assert.deepEqual(drawing.slice(0,4),[0,sy,sw,sh],file+' shot '+row+' leaks into adjacent panel');
        }
        const [,,,,,,x,y,dw,dh]=draws[1];
        assert(x>=0 && x+dw<=w && y>=header.offsetTop+header.offsetHeight && y+dh<caption.offsetTop,'sharp art fits between actual overlay controls');
        assert(Math.abs(dw/dh-sw/sh)<1e-8,'original art proportions preserved');
        const clip=calls.find(([key])=>key==='rect');
        if(clip){const [,cx,cy,cw,ch]=clip;assert(x>=cx && y>=cy && x+dw<=cx+cw+1e-6 && y+dh<=cy+ch+1e-6,'camera cannot clip sharp art');}
        assert.deepEqual(calls.find(([key])=>key==='strokeRect').slice(1),[x,y,dw,dh],'frame follows animated artwork');
      }
    }
  }
}
console.log('Boss transformation: 9 panel ranges, 4 viewports, 2 motion settings passed');
