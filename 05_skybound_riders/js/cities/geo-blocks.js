import * as T from '../../vendor/three/three.module.js';
import {hash} from './profiles.js';
import {globals,glazing,finish} from './materials.js';

// Windows follow the local street bearing. The same rotated footprints are
// registered with the collision system, independently of render distance.
const vertex=`
#include <fog_pars_vertex>
attribute vec4 site,span;
attribute vec2 style;
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel;
void main(){
  vec3 v=position.xzy*vec3(span.xy,site.w);
  mat2 rotation=mat2(span.z,span.w,-span.w,span.z);
  v.xy=rotation*v.xy;
  world=site.xyz+v.xzy;
  vec2 normalPlane=rotation*normal.xz;
  vNormal=vec3(normalPlane.x,normal.y,normalPlane.y);
  float m=abs(normal.x)>.1?span.y:span.x;
  panel=normal.y>.1?uv*span.xy:uv*max(vec2(1.),floor(vec2(m/2.89,site.w/3.43)));
  spec=vec4(style,position.y+.5,site.w);
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  #ifdef USE_FOG
    vFogDepth=length(mvPosition.xyz)*1.03;
  #endif
}`;
const fragment=`
#include <fog_pars_fragment>
varying vec3 world,vNormal;
varying vec4 spec;
varying vec2 panel;
${globals}
${glazing}
void main(){
  float kind=spec.x,seed=spec.y,top=(1.-spec.z)*spec.w;
  float d=length(cameraPosition-world);
  vec3 n=normalize(vNormal);
  vec3 base=mix(vec3(.098,.136,.163),vec3(.63,.547,.424),seed);
  if(seed>.53&&seed<.78)base=vec3(.322,.385,.413);
  if(seed>.17&&seed<.32)base=vec3(.31,.146,.109);
  if(kind==1.)base=mix(base,vec3(.189,.303,.39),.45);
  vec3 col;
  if(n.y>.5){
    // Assembled rooftop plant, drainage and roof panels in building metres.
    float noise=texture2D(panes,world.xz*.0008).a;
    vec2 ac=abs(fract(panel/vec2(8.2,10.7)+seed)-.5);
    vec2 seam=abs(fract(panel/3.73)-.5);
    vec3 concrete=mix(base,vec3(.327,.341,.35),.49);
    col=concrete*incident(n)*(.82+.29*noise);
    float acCover=(1.-smoothstep(.132,.156,ac.x))*(1.-smoothstep(.17,.192,ac.y));
    col=mix(col,vec3(.142,.174,.184),acCover*.56);
    col*=.88+.12*smoothstep(.01,.054,min(seam.x,seam.y));
    vec2 roofEdge=abs(fract(panel/vec2(18.3,26.5)+.23)-.5);
    float unit=(1.-smoothstep(.12,.138,roofEdge.x))*(1.-smoothstep(.17,.191,roofEdge.y));
    float grille=.5+.5*cos(panel.y*3.2);
    col=mix(col,vec3(.031,.052,.075)*(.55+.45*grille),unit*.68);
    col*=.74;
    col+=vec3(.016,.024,.043)*seed;
  }else{
    col=facade(world,n,panel,base,kind,seed);
    col*=vec3(.94,.967,1.)*(.39+.54*smoothstep(0.,13.,spec.w*spec.z)+.052*seed);
    float illuminated=smoothstep(.11,.58,seed)*smoothstep(36.,139.,spec.w);
    float rim=1.-smoothstep(.27,1.04,top);
    float louvre=1.-smoothstep(.012,.045+fwidth(panel.x)*.013,abs(fract(panel.x*.23+.1)-.5));
    col*=1.-.24*louvre;
    col+=rim*illuminated*mix(vec3(.86,.47,.205),vec3(.21,.6,.91),step(.746,seed));
    col+=.044*incident(n)*smoothstep(.24,.92,spec.z);
    float windows=texture2D(panes,(panel+floor(seed*vec2(39.,61.)))*(1./32.)).r;
    col+=vec3(.009,.016,.036)+windows*vec3(1.25,.562,.194)*(.69+.62*seed);
    vec3 gold=vec3(.94,.47,.16);
    float lamps=smoothstep(.19,.62,seed)*(1.-smoothstep(.04,.86,spec.z));
    col+=gold*(.019+.043*seed)*lamps;
  }
  col=mix(col,vec3(.193,.167,.187),smoothstep(510.,6090.,d)*.31);
  gl_FragColor=vec4(col,1.);
  ${finish}
}`;

const tileEdge=768;
export async function mappedBlocks(ctx){
  const {mat,field,quality,root,collision,yieldIfBusy}=ctx;
  const {records,count}=field;
  const tiles=new Map();
  const geometry=new T.BoxGeometry(1,1,1);
  const material=mat.shader('Street-fronts · Taipei',vertex,fragment);
  const low=quality==='low';
  const factor=low?.69:quality==='high'?1.24:1;
  const thresholds=[80,47,29,15,0];
  function add(x,y,z,w,d,h,c,s,kind,phase,rank){
    const a=Math.floor(x/tileEdge),b=Math.floor(z/tileEdge),key=a+b*64;
    let tile=tiles.get(key);
    if(!tile){
      tile={x:(a+.5)*tileEdge,z:(b+.5)*tileEdge,min:y-h*.5,max:y+h*.5,groups:thresholds.map(()=>[])};
      tiles.set(key,tile);
    }
    tile.min=Math.min(tile.min,y-h*.5);
    tile.max=Math.max(tile.max,y+h*.5);
    tile.groups[thresholds.findIndex(v=>rank>=v)].push(x,y,z,h,w,d,c,s,kind,phase);
  }
  let num=0;
  for(let i=0;i<count;i++){
    if(i%3072===0)await yieldIfBusy();
    const p=i*14,x=records.getInt16(p,true)*.5,z=records.getInt16(p+2,true)*.5;
    const w=records.getUint16(p+4,true)*.25,d=records.getUint16(p+6,true)*.25;
    const a=records.getUint16(p+8,true)*Math.PI/65535,h=records.getUint16(p+10,true)*.25;
    const family=records.getUint8(p+12),flag=records.getUint8(p+13);
    const base=field.ground(x,z);
    if(base<1.4||!field.land(x,z))continue;
    const c=Math.cos(a),s=Math.sin(a);
    const v=hash(Math.round(x*2),Math.round(z*2),ctx.seed);
    const kind=family===1||h>76?1:family===2?2:family>=3?3:1+Math.floor(v*2.99);
    const section=Math.min(base-.1,base>7?Math.min(w,d)*.20+2:.97);
    const rank=h*.82+Math.min(24,Math.sqrt(w*d)*.28)+v*7;
    const crown=(h>52||w*d>320&&v>.42)&&!low&&!(flag&4);
    const roof=crown?Math.min(5.7,h*.066):0;
    const height=h+section-roof;
    add(x,base-section+.5*height,z,w,d,height,c,s,kind,v,rank);
    if(crown){
      const dx=(v-.5)*w*.44;
      add(x+c*dx,base+h-.5*roof,z+s*dx,w*(.28+.18*v),d*.36,roof,c,s,3,.84-v*.47,h>140?47:1);
    }
    // An upper mechanical floor never exceeds the declared roof.
    collision.box(x,base-section,z,w,d,base+h,-a);
    num++;
  }
  let groupId=0;
  const active=[];
  for(const tile of tiles.values()){
    if(!(groupId++%46))await yieldIfBusy();
    const packed=new Float32Array(tile.groups.reduce((n,g)=>n+g.length,0));
    const counts=[];
    let offset=0;
    for(const group of tile.groups){
      packed.set(group,offset);
      offset+=group.length;
      counts.push(offset/10);
    }
    delete tile.groups;
    const g=new T.InstancedBufferGeometry();
    g.setIndex(geometry.index);
    for(const name of ['position','normal','uv'])g.setAttribute(name,geometry.getAttribute(name));
    const buffer=new T.InstancedInterleavedBuffer(packed,10);
    g.setAttribute('site',new T.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('span',new T.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('style',new T.InterleavedBufferAttribute(buffer,2,8));
    g.boundingSphere=new T.Sphere(new T.Vector3(tile.x,(tile.min+tile.max)*.5,tile.z),
      Math.hypot(tileEdge*.708+115,.52*(tile.max-tile.min)));
    const mesh=new T.Mesh(g,material);
    mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.name='City · street block';
    root.add(mesh);
    active.push({...tile,mesh,counts});
  }
  let lastX=Infinity,lastZ=Infinity;
  return {num,update(x,z){
    if((x-lastX)**2+(z-lastZ)**2<70**2)return;
    lastX=x;lastZ=z;
    for(const tile of active){
      const {mesh,counts}=tile;
      const d=(Math.hypot(x-tile.x,z-tile.z)-tileEdge*.707)/factor;
      const level=d<690?4:d<1120?3:d<2160?2:d<3880?1:d<6530?0:-1;
      const visible=level>=0?counts[level]:0;
      mesh.visible=visible>0;
      mesh.geometry.instanceCount=visible;
    }
  },dispose(){geometry.dispose();tiles.clear();}};
}
