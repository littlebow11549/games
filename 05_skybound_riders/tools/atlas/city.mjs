// Run with Node 24, @napi-rs/canvas and sharp. Optional arguments restrict cities:
// node tools/atlas/city.mjs [taipei shanghai tokyo hollywood]
// Use SR_BASE_ONLY=1 to rebuild only the overview level.
// Orthographic projection in flight metres, pixel centres sampled at i + 1/2.
// No labels, game overlays or external images baked into either level.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {cities} from '../../js/atlas/cities.js';
import {noise,smooth,mix} from '../../js/cities/profiles.js';
import {cityData} from './city-data.mjs';
const require=createRequire(import.meta.url);
const {createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp');
sharp.concurrency(1);
const {abs,sin,cos,max,min,round,floor,sqrt,PI}=Math;
const palettes={
  taipei:    {land:[31,61,73],foot:[23,78,76],high:[99,140,128],interval:60},
  shanghai:  {land:[40,58,82],foot:[37,74,89],high:[87,116,136],interval:22},
  tokyo:     {land:[35,60,79],foot:[29,78,82],high:[102,122,155],interval:75},
  hollywood: {land:[43,66,77],foot:[50,83,78],high:[161,130,91],interval:45}
};

// Distance in chart pixels to nearest shore. Chamfer passes keep narrow canals
// and the many small islands visible without repeated adaptive shoreline probes.
function coast(height,n) {
  const dist=Float32Array.from(height,h=>h<=0?1e5:0);
  for(const s of [1,-1]){
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=s===1?j*n+i:dist.length-1-j*n-i;
      if(!dist[k])continue;
      let d=dist[k];
      if(i)d=min(d,dist[k-s]+1);
      if(j){
        d=min(d,dist[k-s*n]+1);
        if(i)d=min(d,dist[k-s*(n+1)]+1.4142);
        if(i<n-1)d=min(d,dist[k-s*(n-1)]+1.4142);
      }
      dist[k]=d;
    }
  }
  return dist;
}
function relief(ctx,id,field,n,west,north,mpp) {
  const height=new Float32Array(n*n),frame=ctx.createImageData(n,n),pixels=frame.data;
  const tp=id==='taipei',la=id==='hollywood',sh=id==='shanghai',jp=id==='tokyo';
  const {land,foot,high,interval}=palettes[id];
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++)
    height[k]=field.heightAt(west+(i+.5)*mpp,north+(j+.5)*mpp);
  const shore=coast(height,n);
  const wide=round(120/mpp),gain=tp?1.8:sh?5:la?3:1.8;
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const h=height[k],x=west+(i+.5)*mpp,z=north+(j+.5)*mpp;
    let r,g,b;
    if(h<=0){
      const d=(shore[k]-.5)*mpp;
      const s=.68*Math.exp(-d/(tp?60:145))+.32*Math.exp(-d/590);
      const edge=1-smooth(.15,1.6,shore[k]-.5);
      const band=max(0,1-abs(d-(tp?60:135))/mpp);
      r=10+7*s+edge*39+band*5;g=38+87*s+edge*55+band*19;b=59+91*s+edge*56+band*18;
    }else{
      const east=height[k+min(n-i-1,2)]-height[k-min(i,2)];
      const south=height[k+min(n-j-1,2)*n]-height[k-min(j,2)*n];
      const wx=height[k+min(n-i-1,wide)]-height[k-min(i,wide)];
      const wz=height[k+min(n-j-1,wide)*n]-height[k-min(j,wide)*n];
      const slope=(east*.61+south*.79)*.71/(mpp*4)+(wx*.61+wz*.79)*.29/(2*mpp*wide);
      const shadow=Math.tanh(slope*gain);
      const detail=noise(x/1110,z/1110)*.67+noise(x/340,z/340)*.33;
      const relief=smooth(5,sh?16:40,h);
      const altitude=smooth(12,sh?180:la?325:tp?640:540,h);
      const type=field.land(x,z),path=field.surface(x,z);
      const park=type<130||path===40||path===80?.94:0;
      const mountain=max(park,relief);
      const t=h/interval;
      const width=min(.34,max(.012,sqrt(east*east+south*south)*.29/interval));
      const line=t>.5?1-smooth(.05,1,abs(t-round(t))/width):0;
      const glow=shadow*(34+altitude*18)*relief+line*19;
      const tint=(detail-.5)*25;
      r=mix(land[0],mix(foot[0],high[0],altitude),mountain)+glow+tint;
      g=mix(land[1],mix(foot[1],high[1],altitude),mountain)+glow+tint;
      b=mix(land[2],mix(foot[2],high[2],altitude),mountain)+glow*.85+tint;
      if(la&&h<5){
        const sand=1-smooth(3.4,5,h);
        r+=sand*126;g+=sand*78;b+=sand*22;
      }
      const lane=path>=160?16:type>=185?8:0;
      r+=lane;g+=lane;b+=lane;
    }
    pixels[k*4]=r;pixels[k*4+1]=g;pixels[k*4+2]=b;pixels[k*4+3]=255;
  }
  ctx.putImageData(frame,0,0);
}

function architecture(ctx,rows,hero,chart){
  const roofs=['#456479','#527388','#618498','#7496a7','#84acbb','#aaceda','#d1e6de'];
  const groups=roofs.map(()=>[]);
  const visible=rows.filter(({x,z,w,d})=>max(abs(x-chart.x),abs(z-chart.z))<chart.span*.5+max(w,d));
  for(const o of visible){
    const grade=min(6,(hero?3:0)+floor(sqrt(o.h/14)));
    groups[grade].push(o);
  }
  function fill(items,color,shade=false){
    ctx.fillStyle=color;
    for(let i=0;i<items.length;i+=700){
      ctx.beginPath();
      for(let j=i;j<min(i+700,items.length);j++){
        const {x,z,w,d,a,h,round}=items[j];
        const offset=shade?min(48,max(2,h*.32)):0;
        const u=x+offset*.72,v=z+offset;
        if(round){
          ctx.moveTo(u+w*.5,v);
          ctx.ellipse(u,v,w*.5,d*.5,0,0,2*PI);
          ctx.closePath();
        }else if(!a)ctx.rect(u-w*.5,v-d*.5,w,d);
        else{
          const c=cos(a),s=sin(a),X=w*c*.5,Y=w*s*.5,U=-d*s*.5,V=d*c*.5;
          ctx.moveTo(u-X-U,v-Y-V);ctx.lineTo(u+X-U,v+Y-V);
          ctx.lineTo(u+X+U,v+Y+V);ctx.lineTo(u-X+U,v-Y+V);ctx.closePath();
        }
      }
      ctx.fill();
    }
  }
  fill(visible,'#0a1d31b0',true);
  groups.forEach((items,i)=>fill(items,roofs[i]));
}

function streets(ctx,id,data,mpp) {
  ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(width,color){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  const groups=Array.from({length:8},()=>[]);
  for(const road of data.roads){
    const {type,raised}=road;
    groups[type===9?0:type===8?1:type>=5?7:raised?6:type].push(road);
  }
  const inks=['#81a5ad','#a8c1c5','#7895a5','#94afbb','#bad1d6','','#d3ddd7','#ecad60'];
  groups.forEach((items,i)=>{
    if(!items.length)return;
    const w=max([6,53,8,11,14,0,13,18][i],mpp*[.6,2,.48,.7,1,0,1.05,1.5][i]);
    ctx.beginPath();
    for(const {x,z,u,v} of items){ctx.moveTo(x,z);ctx.lineTo(u,v);}
    if(i>=4)stroke(w+1.4*mpp,'#163348c0');
    stroke(w,inks[i]);
  });
  function express(w,curve,accent='#ffc276'){
    ctx.beginPath();curve();
    // Keep major crossings legible when the full chart is fit into a phone.
    const band=1.8;
    stroke(max(band*mpp,w)+max(6,mpp*2),'#12263f');stroke(max(band*mpp,w*.89),accent);
    if(w/mpp>5)stroke(1.1*mpp,'#995c3a');
  }
  for(const {x,y,z,length,angle,width} of data.routes){
    const half=length*.5;
    const dx=cos(angle)*half,dz=-sin(angle)*half;
    express(width,()=>{ctx.moveTo(x-dx,z-dz);ctx.lineTo(x+dx,z+dz);});
  }
}

const directory=type=>fileURLToPath(new URL('../../assets/'+type+'/pic/atlas/',import.meta.url));
async function generate(id,level,data) {
  const chart=cities[id][level];
  const n=1664,mpp=chart.span/n;
  const west=chart.x-chart.span*.5,north=chart.z-chart.span*.5;
  const canvas=createCanvas(n,n),ctx=canvas.getContext('2d');
  relief(ctx,id,data.field,n,west,north,mpp);
  ctx.scale(1/mpp,1/mpp);ctx.translate(-west,-north);
  architecture(ctx,data.buildings,false,chart);
  architecture(ctx,data.landmarks,true,chart);
  streets(ctx,id,data,mpp);
  const source=directory('source')+chart.file.replace('.webp','.png');
  const target=directory('runtime')+chart.file;
  // A fixed-size indexed colour source keeps thin lines crisp. The runtime
  // export is lossless relative to this chart palette.
  const raw={width:n,height:n,channels:4};
  const png=await sharp(ctx.getImageData(0,0,n,n).data,{raw}).removeAlpha()
    .png({compressionLevel:4,palette:true,colours:128,dither:0,effort:1}).toFile(source);
  const webp=await sharp(source).webp({lossless:true,effort:0}).toFile(target);
  const rgb=p=>sharp(p).removeAlpha().raw().toBuffer();
  assert((await rgb(source)).equals(await rgb(target)),chart.file+' RGB mismatch');
  console.log(chart.file,n,png.size,webp.size,'identical RGB');
}
for(const type of ['source','runtime'])mkdirSync(directory(type),{recursive:true});
for(const id of Object.keys(cities)){
  if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
  const data=await cityData(id);
  console.log(id,data.buildings.length,'blocks',data.roads.length,'road segments');
  for(const level of process.env.SR_BASE_ONLY?['base']:['base','detail'])await generate(id,level,data);
}
