// Coastal sage scrub and exposed scree over the existing 32 m height field.
// A mound follows the local grade. Two tufts break up the solid silhouette
// without the per-leaf geometry or overdraw of the taller roadside groves.
import * as T from '../../vendor/three/three.module.js';
import {hash,noise} from './profiles.js?v=r54-world';
import {finish,globals} from './materials.js?v=r54-world';
import {architecture} from './architecture.js?v=r54-world';

const vertex=/* glsl */`
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
attribute vec4 root,grade;
attribute vec3 tuft;
uniform float reach;
varying vec3 pigment,leaf;
varying vec2 grain;
${globals}
void main(){
  float phase=grade.z;
  float rock=step(grade.w,0.);
  float angle=phase*6.283185;
  mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec2 offset=spin*(position.xz*mix(vec2(.82,.87),vec2(1.28,.78),rock));
  float stop=reach*(.46+.54*fract(phase*13.));
  float depth=length(root.xz-cameraPosition.xz);
  float fade=1.-smoothstep(stop*.7,stop,depth);
  fade*=1.-smoothstep(760.,1420.,abs(cameraPosition.y-root.y));
  float radius=root.w*fade;
  float height=abs(grade.w)*fade;
  vec3 p=root.xyz;
  p.xz+=offset*radius;
  p.y+=dot(offset*radius,grade.xy)+position.y*height;
  vec3 n=normalize(vec3(offset.x-grade.x,.77,offset.y-grade.y));
  float crown=clamp(position.y,0.,1.);
  float key=max(0.,dot(n,sun));
  float variety=fract(phase*5.1);
  vec3 sage=mix(vec3(.061,.068,.03),vec3(.168,.153,.073),variety);
  vec3 shale=mix(vec3(.16,.086,.056),vec3(.375,.234,.126),variety);
  pigment=mix(sage,shale,rock)*(.48+.66*crown+1.24*key);
  pigment+=vec3(.071,.042,.014)*(.38+key)*crown;
  leaf=tuft;
  grain=(position.xz+tuft.xy)*.025+vec2(phase,phase*.273);
  vec4 mvPosition=viewMatrix*vec4(p,1.);
  if(tuft.z>0.){
    // Both crowns keep distinct world-space centres, including when banking.
    vec2 spread=vec2(radius*.72,height*.72)*tuft.z*(1.-rock);
    mvPosition.xy+=tuft.xy*spread;
    pigment*=1.12+.45*tuft.y;
  }
  gl_Position=projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
}`;
const fragment=/* glsl */`
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec3 pigment,leaf;
varying vec2 grain;
uniform sampler2D panes;
void main(){
  #include <clipping_planes_fragment>
  float speck=texture2D(panes,grain).a;
  if(leaf.z>0.&&dot(leaf.xy,leaf.xy)>.26+1.18*speck)discard;
  gl_FragColor=vec4(pigment*(.45+1.07*speck),1.);
  ${finish}
}`;

function shrubMesh(ctx,limit,reach){
  const g=new T.InstancedBufferGeometry();
  const p=[],tuft=[],index=[];
  const add=(x,y,z,u=0,v=0,size=0)=>{p.push(x,y,z);tuft.push(u,v,size);};
  // Faceted low cover and angular rocks share an irregular, buried skirt.
  add(-.24,.83,.04);add(.35,.72,-.08);
  add(-1.05,-.19,-.06);add(-.57,-.13,.8);add(.58,-.21,.68);
  add(1.12,-.18,.04);add(.57,-.17,-.81);add(-.49,-.16,-.74);
  index.push(0,2,3, 0,3,4, 0,4,1, 1,4,5, 1,5,6, 1,6,7, 1,7,0, 0,7,2);
  for(const [x,y,z,s] of [[-.28,.79,.07,1],[.35,.68,-.13,.89]]){
    const k=p.length/3;
    add(x,y,z,-1,-1,s);add(x,y,z,1,-1,s);add(x,y,z,1,1,s);add(x,y,z,-1,1,s);
    index.push(k,k+1,k+2,k,k+2,k+3);
  }
  const data=new T.InstancedInterleavedBuffer(new Float32Array(limit*8),8).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('tuft',new T.Float32BufferAttribute(tuft,3));
  g.setAttribute('root',new T.InterleavedBufferAttribute(data,4,0));
  g.setAttribute('grade',new T.InterleavedBufferAttribute(data,4,4));
  g.setIndex(index);
  g.instanceCount=0;
  const shader=ctx.mat.shader('Coastal sage and shale',vertex,fragment,
    {uniforms:{reach:{value:reach}},side:T.DoubleSide});
  const mesh=new T.Mesh(g,shader);
  mesh.name='Chaparral · coastal sage and shale';
  g.boundingSphere=new T.Sphere();
  mesh.visible=false;
  ctx.root.add(mesh);
  return {mesh,data};
}

const tile=112;
const {sin,cos,abs,floor,min,max}=Math;
function cluster(ctx,i,j){
  const {field,seed,collision,custom}=ctx;
  const {pitch,side,heights}=field,mid=(side-1)/2;
  // The tile plus the largest clump spans less than 98 m from centre.
  const nearSite=custom.paved((i+.5)*tile,(j+.5)*tile,98);
  const rows=[];
  // A rock outcrop or a stand of sage shares a centre and tonal range,
  // but each plant has its own slope, radius and taper.
  for(let k=0;k<38;k++){
    const id=i*47+k;
    const px=(i+hash(id,j,seed+727))*tile,pz=(j+hash(id,j,seed+425))*tile;
    const y=field.ground(px,pz);
    if(y<148)continue;
    const wild=field.land(px,pz)<130;
    const patch=noise(px*.011,pz*.011,439);
    const count=2+floor(hash(id,j,seed+333)*9);
    const rock=hash(id,j,seed+11)<.16+.19*(1-patch);
    const slopeArea=wild?1:min(.63,(y-145)*.006);
    if(hash(id,j,seed+821)>slopeArea*(.32+1.28*patch))continue;
    for(let n=0;n<count;n++){
      const unit=id*16+n;
      const phase=hash(unit,j,seed+512);
      const a=hash(unit,j,seed+606)*6.283185;
      const r=n===0?0:2.8+hash(unit,j,seed+214)*(rock?4.15:9.35);
      const x=px+sin(a)*r,z=pz+cos(a)*r;
      if(field.land(x,z)>158||field.surface(x,z)>=80||(nearSite&&custom.paved(x,z,2.2)))continue;
      const h=field.ground(x,z);
      const width=(rock ? .78:1.28)+hash(unit,j,seed+999)*(rock?2.43:2.76);
      if((!wild||h<215)&&collision.probe(x,h+1.2,z,width*.63))continue;
      // The same pair of triangles as field.ground. A clump inherits its
      // foot's plane without another four height queries per instance.
      const u=x/pitch+mid,v=z/pitch+mid;
      const ix=floor(u),iz=floor(v),q=ix+iz*side;
      if(ix<0||iz<0||ix>=side-1||iz>=side-1)continue;
      const dx=(u-ix>v-iz?heights[q+1]-heights[q]:heights[q+side+1]-heights[q+side])/pitch;
      const dz=(heights[q+side+1]-heights[q])/pitch-dx;
      const height=rock?-(.24+width*.238):.45+width*(.18+.23*phase);
      rows.push(x,h,z,width,dx,dz,phase,height);
    }
  }
  return rows.length?new Float32Array(rows):null;
}

function hillside(ctx){
  const low=ctx.quality==='low',high=ctx.quality==='high';
  const limit=low?1460:high?3370:2440,reach=low?555:high?741:638;
  const {data,mesh}=shrubMesh(ctx,limit,reach);
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),heading=new T.Vector3();
  const previous=new T.Vector3(),ahead=new T.Vector3(),priorRight=new T.Vector3(),right=new T.Vector3();
  const cache=new Map(),visible=[];
  // Fill complete radial bands. Even at the instance limit the last band
  // fades to grade, rather than cutting off a square at a tile boundary.
  const bands=Array.from({length:48},()=>[]);
  mesh.geometry.addEventListener('dispose',()=>{
    cache.clear();visible.length=0;
    for(const band of bands)band.length=0;
  });
  let projection=0,first=true;
  function inside(x,y,z,pad,reflect){
    for(const plane of frustum.planes){
      const n=plane.normal;
      if(n.x*x+n.z*z+(reflect?abs(n.y*y):n.y*y)+plane.constant < -pad)return false;
    }
    return true;
  }
  return function update({camera}){
    if(!camera)return;
    camera.getWorldDirection(heading);
    right.setFromMatrixColumn(camera.matrixWorld,0);
    const f=camera.projectionMatrix.elements[0];
    if(!first&&abs(projection-f)<.042&&heading.dot(ahead)>.999&&right.dot(priorRight)>.999&&
      previous.distanceToSquared(camera.position)<14*14)return;
    first=false;projection=f;priorRight.copy(right);ahead.copy(heading);previous.copy(camera.position);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const {x,z}=camera.position;
    const reflect=!low&&ctx.field.nearWater(x,z,reach);
    const ix=floor(x/tile),iz=floor(z/tile),range=Math.ceil(reach/tile)+1;
    for(const [key,t] of cache)if(abs(t.i-ix)>range||abs(t.j-iz)>range)cache.delete(key);
    visible.length=0;
    for(const band of bands)band.length=0;
    if(camera.position.y<2050){
      for(let j=iz-range;j<=iz+range;j++)for(let i=ix-range;i<=ix+range;i++){
        const cx=(i+.5)*tile,cz=(j+.5)*tile;
        const distance=(cx-x)**2+(cz-z)**2;
        if(distance>(reach+104)**2)continue;
        const h=ctx.field.ground(cx,cz);
        if(h<111||!inside(cx,h,cz,132+.055*Math.sqrt(distance),reflect))continue;
        const key=i+j*1024;
        let t=cache.get(key);
        if(!t){
          t={i,j,rows:cluster(ctx,i,j)};
          cache.set(key,t);
        }
        const rows=t.rows;
        if(!rows)continue;
        const base=visible.length*4096;
        visible.push(rows);
        for(let a=0;a<rows.length;a+=8){
          const px=rows[a],py=rows[a+1],pz=rows[a+2];
          const phase=rows[a+6]*13;
          const d=Math.sqrt((px-x)**2+(pz-z)**2);
          const cutoff=reach*(.46+.54*(phase-floor(phase)));
          if(d>cutoff+16||!inside(px,py,pz,21+d*.067,reflect))continue;
          const k=min(bands.length-1,floor(d/cutoff*bands.length));
          bands[k].push(base+a);
        }
      }
    }
    const out=data.array;
    let n=0,k=0;
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(const band of bands){
      if(n+band.length>limit)break;
      for(const code of band){
        // At most 38 centres × 10 clumps × 8 components fit in a tile.
        const rows=visible[code>>12],a=code&4095;
        const px=rows[a],py=rows[a+1],pz=rows[a+2];
        x0=min(x0,px);x1=max(x1,px);
        y0=min(y0,py);y1=max(y1,py);
        z0=min(z0,pz);z1=max(z1,pz);
        for(let j=0;j<8;j++)out[n*8+j]=rows[a+j];
        n++;
      }
      k++;
    }
    mesh.material.uniforms.reach.value=reach*(k/bands.length);
    mesh.geometry.instanceCount=n;
    mesh.visible=n>0;
    if(n){
      // The regular and water cameras test this sphere independently.
      // Expand past the furthest root for width, grade and leaf overhang.
      const bounds=mesh.geometry.boundingSphere;
      bounds.center.set((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
      let radius=0;
      for(let i=0;i<n*8;i+=8){
        const dx=out[i]-bounds.center.x,dy=out[i+1]-bounds.center.y,dz=out[i+2]-bounds.center.z;
        radius=max(radius,dx*dx+dy*dy+dz*dz);
      }
      bounds.radius=Math.sqrt(radius)+18;
      data.clearUpdateRanges();data.addUpdateRange(0,n*8);data.needsUpdate=true;
    }
  };
}

// Santa Monica beach amenities. Centres and orientation from the same
// 2026-12-29 Geofabrik extract as the pier, © OpenStreetMap contributors
// (ODbL 1.0). Station shapes, colours, parasols and planting are stylised.
// [OSM way, east, south, shore normal angle] in metres and radians.
const lookouts=[
  [785455706,-12891.84,3377.10,.831],[785455705,-12768,3507.18,.801],
  [785455704,-12596.54,3680.88,.80],[785455703,-12440.58,3844.48,.61],
  [785455702,-12314.28,3983.51,.791],[440858122,-12185.74,4128.53,.80],
  [440858126,-12071.75,4262.57,.79],[742697981,-11970.90,4368.01,.73],
  [539504487,-11778.10,4556.36,.96],[539504526,-11668.13,4662.62,.79],
  [742698254,-11538.10,4793.03,.70],[539504612,-11407.26,4951.80,.73],
  [785455701,-11279.98,5083.14,.66],[785455700,-11158.12,5229.59,.61],
  [785455699,-11039.42,5373.27,.61],[785455698,-10922.13,5520,.63]
];
const courts=[
  [478539357,-12329.32,3741.71],[478539358,-12322.79,3700.48],
  [478539360,-12275.61,3767.92],[478539362,-12262.67,3755.02],
  [478539364,-12294.97,3751.89],[478539366,-12282.23,3738.62],
  [478539368,-12309.81,3760.70],[478539370,-12287.74,3780.53],
  [482080343,-12317.10,3729],[482080344,-12304.19,3716.79]
];
const chalk=0xfff3db,lagoon=0x7ec3d4,teal=0x3b7990,cedar=0x9c6941;
const orange=0xff622d,navy=0x244e63,lemon=0xffcb4d;
const parasol=[0xe4523e,0x368d9f,0xe39045,0x3b6398,0x56b5ac];

function beachFrame(ctx,a,x,z,angle){
  const {field}=ctx,base=field.heightAt(x,z),c=cos(angle),s=sin(angle);
  const p=(u,y,v)=>[x+u*c+v*s,base+y,z-u*s+v*c];
  const grade=(u,v)=>field.heightAt(x+u*c+v*s,z-u*s+v*c)-base;
  const box=(u,y,v,w,h,d,paint,mode=.38)=>a.box(...p(u,y,v),w,h,d,paint,mode,angle);
  const beam=(from,to,r,paint,mode=.33)=>a.beam(p(...from),p(...to),r,paint,mode,4);
  return {p,grade,box,beam,base};
}

function lookout(ctx,a,[id,x,z,axis]){
  const angle=axis-Math.PI*.5;
  const {p,grade,box,beam,base}=beachFrame(ctx,a,x,z,angle);
  const heel=grade(-1,-9)+.12,h=max(1.98,heel+.53);
  if(base<0)return;
  a.shadow(x,z,3.8,6.75,.51,5);
  for(const u of [-1.81,1.81])for(const v of [-1.63,1.63]){
    beam([u,grade(u,v)-.26,v],[u,h,v],.18,cedar);
    beam([u,h+.74,v],[u,h+2.32,v],.071,chalk);
  }
  box(0,h-.11,0,5.47,.22,5.27,teal);
  box(0,h+.47,0,3.84,.93,3.51,lagoon,.52);
  box(0,h+1.53,0,3.67,1.21,3.31,navy,.42);
  box(0,h+2.2,0,4.74,.19,4.25,chalk,.63);
  box(0,h+2.32,0,4.66,.09,4.17,teal);
  for(const side of [-1,1]){
    beam([0,h+.94,1.68*side],[0,h+2.16,1.68*side],.049,chalk);
    beam([side*2.54,h,2.49],[side*2.54,h+.86,2.49],.063,teal);
    beam([side*2.54,h+.86,2.49],[side*2.54,h+.86,-2.51],.069,teal);
    beam([side*2.54,h,-2.51],[side*2.54,h+.86,-2.51],.063,teal);
    const u=-1+side*.74;
    beam([u,h+.73,-2.59],[u,heel+.73,-9],.068,teal);
    beam([u,heel,-9],[u,heel+.73,-9],.066,teal);
    beam([u,h,-2.59],[u,h+.73,-2.59],.066,teal);
  }
  beam([-2.54,h+.86,2.49],[2.54,h+.86,2.49],.069,chalk);
  beam([-1.45,h+.1,1.82],[-1.24,h+1.58,1.82],.165,orange,.73);
  a.quad(p(-1.81,h,-2.6),p(-.19,h,-2.6),p(-.19,heel,-9),p(-1.81,heel,-9),lagoon,.51);
  beam([2.38,h,-1.97],[2.38,h+4.25,-1.97],.066,chalk);
  a.quad(p(2.38,h+4.19,-1.97),p(3.8,h+4.1,-1.6),p(3.84,h+3.39,-1.51),
    p(2.38,h+3.46,-1.97),id%4?lemon:orange,.8);
  ctx.collision.box(x,base-.19,z,5.27,5.16,base+h+2.39,angle);
  ctx.collision.beam(p(-1,h,-2.6),p(-1,heel,-9),.77);
  ctx.collision.beam(p(2.38,h,-1.97),p(2.38,h+4.25,-1.97),.08);
}

function beachCourt(ctx,a,x,z,angle){
  const {p,beam,base}=beachFrame(ctx,a,x,z,angle);
  if(base<0)return;
  for(const d of [-1,1]){
    beam([0,-.12,d*4.62],[0,2.55,d*4.62],.086,orange,.77);
    ctx.collision.beam(p(0,-.12,d*4.62),p(0,2.55,d*4.62),.095);
    const u=8*d,v=4*d;
    a.quad(p(u,.043,v),p(u,.043,-v),p(u-.12*d,.043,-v),p(u-.12*d,.043,v),chalk,.7);
    a.quad(p(u,.043,v),p(-u,.043,v),p(-u,.043,v-.12*d),p(u,.043,v-.12*d),chalk,.7);
  }
  for(let j=0;j<6;j++){
    const y=1.45+.19*j;
    a.quad(p(0,y,-4.61),p(0,y,4.61),p(0,y+.053,4.61),p(0,y+.053,-4.61),
      j===5?chalk:teal,.46);
  }
  ctx.collision.box(x,base+1.44,z,.056,9.28,base+2.54,angle);
}

function umbrella(ctx,a,x,z,index,angle){
  const {p,beam,base}=beachFrame(ctx,a,x,z,angle);
  if(base<2||ctx.field.land(x,z)>149||ctx.custom.paved(x,z,5)||
    ctx.collision.probe(x,base+1.25,z,1.83))return;
  const r=1.47+.41*hash(index,167,ctx.seed),color=parasol[index%parasol.length];
  const panel=j=>p(r*sin(j*Math.PI/4),1.83,r*cos(j*Math.PI/4));
  a.shadow(x,z,r*1.19,r*1.86,.43);
  beam([0,-.16,0],[0,2.37,0],.052,chalk,.51);
  for(let j=0;j<8;j++)a.tri(panel(j),panel(j+1),p(0,2.38,0),j%2?chalk:color,.62);
  a.quad(p(-.81,.052,-.7),p(-.05,.052,-.7),p(-.05,.052,1.21),p(-.81,.052,1.21),color,.54);
  ctx.collision.disc(x,base+1.81,z,r,base+2.38);
  ctx.collision.disc(x,base,z,.06,base+1.84);
}

function fanPalm(ctx,a,x,z,index){
  const {field,seed,collision}=ctx,y=field.heightAt(x,z);
  const h=12+8*hash(index,45,seed);
  if(y<3||field.land(x,z)>178||collision.probe(x,y+2,z,1.6)||collision.probe(x,y+h,z,3.15))return;
  const base=[x,y-.31,z],elbow=[x+.23,y+h*.53,z+.2],top=[x-.43,y+h,z-.11];
  a.shadow(x,z,3.45,8.73,.37,3);
  a.beam(base,elbow,.31,cedar,.29,5,.22);
  a.beam(elbow,top,.22,cedar,.29,5,.21);
  collision.beam(base,elbow,.25,'tree');collision.beam(elbow,top,.23,'tree');
  const n=ctx.quality==='low'?8:11;
  for(let j=0;j<n;j++){
    const angle=j*2.4+index*.61,c=cos(angle),s=sin(angle);
    const length=4.83-1.56*j/n;
    const leaf=(t,w)=>[top[0]+c*t*length+s*w,y+h+(.83+3.21*j/n)*t-3.12*t*t,top[2]+s*t*length-c*w];
    const hue=j%3===0?0x647439:j%3===1?0x6a843d:0x465c2d;
    a.tri(top,leaf(.41,-.62),leaf(.41,.62),hue,.36);
    a.quad(leaf(.41,-.62),leaf(.72,-.42),leaf(.72,.42),leaf(.41,.62),hue,.43);
    a.tri(leaf(.72,-.42),leaf(1,0),leaf(.72,.42),hue,.4);
  }
  collision.disc(top[0],y+h-1.29,top[2],2.83,y+h+1.06,'tree');
}

// One depth-tested translucent pass for the beach only. Project every strip
// back onto the actual grade, especially at the lip of the wet strand.
function sandShadows(ctx){
  const p=[],attenuation=[],idx=[];
  const [sx,,sz]=ctx.profile.sun,d=Math.hypot(sx,sz),dx=-sx/d,dz=-sz/d;
  function stamp(x,z,width,length,opacity,rows=2){
    for(let j=0;j<=rows;j++){
      const v=2*j/rows-1;
      for(let i=0;i<=2;i++){
        const u=i-1;
        const a=x+u*width*dz+(v+.47)*length*dx;
        const b=z-u*width*dx+(v+.47)*length*dz;
        const n=p.length/3;
        p.push(a,ctx.field.ground(a,b)+.047,b);
        attenuation.push(u,v,opacity);
        if(j&&i)idx.push(n-4,n-3,n,n-4,n,n-1);
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('falloff',new T.Float32BufferAttribute(attenuation,3));
    geo.setIndex(idx);
    const material=ctx.mat.shader('Foreshore contact',`
      attribute vec3 falloff;
      varying vec3 shade;
      void main(){
        shade=falloff;
        shade.z*=1.-smoothstep(310.,810.,distance(position,cameraPosition));
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,`
      varying vec3 shade;
      void main(){
        float value=1.-smoothstep(.18,1.,dot(shade.xy,shade.xy));
        gl_FragColor=vec4(.023,.017,.029,shade.z*value);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,{transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,fog:false});
    const shade=new T.Mesh(geo,material);
    shade.name='Pacific Strand · contact shade';
    ctx.root.add(shade);
    return shade;
  }
  return {stamp,finish};
}

function beach(ctx){
  const a=architecture(ctx,'Pacific Strand · rescue towers and courts');
  const shadows=sandShadows(ctx);a.shadow=shadows.stamp;
  for(const site of lookouts)lookout(ctx,a,site);
  for(const [,x,z] of courts)beachCourt(ctx,a,x,z,-.73);
  // Multi-court areas w482872967, w482873360. Leave space between nets.
  for(const [x,z,n] of [[-11040.76,5239.41,7],[-10931.63,5375.76,4]]){
    for(let i=0;i<n;i++){
      const d=(i-(n-1)/2)*22.3;
      beachCourt(ctx,a,x+cos(.89)*d,z+sin(.89)*d,-.89);
    }
  }
  // Only the small beach props are scattered. Stay inland of every
  // lookout and out of the pier, surveyed lanes and water approach.
  for(let i=2;i<14;i++){
    const [,x,z,axis]=lookouts[i],c=cos(axis),s=sin(axis);
    for(let k=0;k<3;k++){
      const along=(k-1)*54+24*hash(i,k,ctx.seed+53);
      const inland=32+54*hash(i,k,ctx.seed+362);
      const count=2+floor(4*hash(i,k,ctx.seed+299));
      for(let j=0;j<count;j++){
        const m=i*43+k*7+j,phi=hash(m,13,ctx.seed)*6.28;
        const q=3+4.9*hash(m,18,ctx.seed);
        umbrella(ctx,a,x+c*inland+s*along+sin(phi)*q,
          z-s*inland+c*along+cos(phi)*q,m,phi);
      }
    }
  }
  // Ocean Front Walk. These groups use OSM n11760155642–43,
  // n12822745380–94, n12822768401, n6468439870 and tree-row centres.
  const palms=[[-11710.3,4294.9],[-11705,4301.6],[-11639.4,4405.2],
    [-11478.5,4634.9],[-11469.1,4634.9],[-11452.9,4627.2],[-11442.5,4638.4],
    [-11455.4,4656.1],[-11449.7,4653.8],[-11370,4722.7],
    [-10988.3,5094.6],[-10988.6,5114.2],[-10836.2,5320.6],[-10783.7,5388.1]];
  palms.forEach(([x,z],i)=>fanPalm(ctx,a,x,z,i));
  const mesh=a.finish({side:T.DoubleSide}),shade=shadows.finish();
  return ({x,z})=>{
    const d=(x+11888)**2+(z-4466)**2;
    mesh.visible=d<3300**2;
    shade.visible=d<2380**2;
  };
}

export function chaparral(ctx){
  const hill=hillside(ctx),strand=beach(ctx);
  return {update(view){hill(view);strand(view);}};
}
