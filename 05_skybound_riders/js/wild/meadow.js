// The player moves over 12 m flower patches. Only new patches sample the underlying
// terrain. Matrices in still-visible patches are reused across camera moves.
import * as T from '../../vendor/three/three.module.js';
import {plantBox} from './canopy-view.js?v=r55-flight';
import {hash,noise,smooth,TAU,randomSeed} from '../math.js?v=r54-world';
import {heightAt,falls} from './land.js?v=r54-world';
import {colonies,flowerBank} from './meadow-bloom.js?v=r55-flight';

// No Object3D, Euler change callback or growing arrays per plant. Use the
// same half-angle terms as Matrix4.compose for a pure yaw. On slopes only
// the two horizontal axes shear. Poppies and conifers stay upright.
export function placePlant(m,n,x,y,z,width,height,depth,yaw,rise=0,grade=0){
  const s=Math.sin(yaw*.5),c=Math.cos(yaw*.5);
  const xx=1-s*(s+s),zx=c*(s+s);
  const a=xx*width,b=-zx*width,d=zx*depth,e=xx*depth;
  m[n]=a;m[n+1]=rise||grade?rise*a+grade*b:0;m[n+2]=b;m[n+3]=0;
  m[n+4]=0;m[n+5]=height;m[n+6]=0;m[n+7]=0;
  m[n+8]=d;m[n+9]=rise||grade?rise*d+grade*e:0;m[n+10]=e;m[n+11]=0;
  m[n+12]=x;m[n+13]=y;m[n+14]=z;m[n+15]=1;
}

export function meadowStream(grass,petals,drifts,quality,cups,floor=heightAt,view=null,bankGrass=null){
  const low=quality==='low',high=quality==='high';
  const cells=low?3:high?6:5;
  const density=low?7:high?11:9;
  const width=12,step=width/density;
  const cache=new Map();
  const grassList=view?.tiles(grass,33,true),petalList=view?.tiles(petals,34),stripList=view?.tiles(drifts,101);
  const cupList=cups&&view?.tiles(cups,14.6,false,true);
  const box=(m,n)=>view&&n&&(!low||n>8)?plantBox(new Float64Array(7),0,m,0,n*16):null;
  const limit=density*density;
  const stalks=new Float32Array(limit*16),hues=new Float32Array(limit*3);
  const blades=new Float32Array(limit*16),greens=new Float32Array(limit*3);
  let bankMesh,bankList,anyPlain=false,anyBank=false;
  const flowers=new Float32Array(limit*16),colours=new Float32Array(limit*3);
  const matrices=new Float32Array(64),tints=new Float32Array(12);
  const empty=new Float32Array(0);
  // Recycle exact-size buffers only after their rows have left the
  // active tile set. Cap idle memory at 128/256/384 KiB by quality.
  const spare=[],budget=low?32768:high?98304:65536;
  let retained=0;
  function release(array){
    const n=array.length;
    if(!n||retained+n>budget)return;
    const bin=(spare[n]??=[]);
    if(bin.length>=24)return;
    retained+=n;bin.push(array);
  }
  function take(a,n){
    if(!n)return empty;
    const buffer=spare[n]?.pop();
    if(!buffer)return a.slice(0,n);
    retained-=n;
    if(n===a.length)buffer.set(a);
    else if(n<42)for(let i=0;i<n;i++)buffer[i]=a[i];
    else buffer.set(a.subarray(0,n));
    return buffer;
  }
  const key=(x,z)=>x*65536+z;
  let previousX,previousZ,px=NaN,pz=NaN,nearReady=false;
  const reach=low?9:high?14:12;
  const swaths=new Map();
  const sampleRate=low?.53:high?.347:.528;
  const specimen=new Uint8Array(limit);
  function tuft(ix,iz){
    let count=0;
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const u=ix*2+i,v=iz*2+j;
      const x=(u+hash(u+3,v)) * 6,z=(v+hash(v+33,u))*6;
      if(z<7400||z>15450)continue;
      const valley=flowerBank(x,z);
      // The surface is updated before the plants. Reuse its resident
      // triangles for gentle river slopes, and retain exact samples by
      // the river, at a cliff or near a planting threshold.
      let y=valley?floor(x,z):heightAt(x,z);
      const fine=valley&&y>=14&&y<=837;
      if(valley&&!fine)y=heightAt(x,z);
      if(y<13||y>838)continue;
      const sample=fine?floor:heightAt;
      let pitch=(sample(x+4,z)-y)*.25,roll=(sample(x,z+4)-y)*.25;
      if(fine&&pitch*pitch+roll*roll>.043){
        y=heightAt(x,z);
        pitch=(heightAt(x+4,z)-y)*.25;roll=(heightAt(x,z+4)-y)*.25;
      }
      // Long mid-distance patches must hug a flat meadow. No flower cards
      // in the foam of the upper river, on a cliff or on the intertidal sand.
      if(pitch*pitch+roll*roll>.078)continue;
      let cluster=noise(x*.031,z*.028);
      if(valley)cluster+=valley*.83*(colonies(x,z)-cluster);
      const size=hash(u+443,v);
      const amount=smooth(.20,.64,cluster);
      const w=5.2+size*2.85;
      placePlant(matrices,count*16,x,y-.27,z,w*(1+valley*.49),.86+cluster*.53+size*.31,w*(1+valley*.119),hash(v,u)*Math.PI,pitch,roll);
      tints[3*count]=.66+amount*.47;tints[3*count+1]=.72+size*.67;tints[3*count+2]=amount;
      count++;
    }
    return {bounds:box(matrices,count),matrices:take(matrices,count*16),tints:take(tints,count*3)};
  }
  function fill(ix,iz){
    let stems=0,reeds=0,buds=0,chosen=0;
    for(let i=0;i<density;i++)for(let j=0;j<density;j++){
      const a=ix*density+i,b=iz*density+j,seed=hash(a-146,b);
      const v=hash(b+212,a),x=(a+seed)*step,z=(b+v)*step;
      // The nearest cells always use the fine terrain triangles. Reuse
      // their interpolation for all three root samples, even on the phone.
      const h=floor(x,z);
      const shore=z<7400;
      if(h<(shore?9.3:2.7)||h>955)continue;
      if(z>falls.z+8&&z<falls.z+727&&Math.abs(x-falls.x)<208&&h<117.1)continue;
      const rise=floor(x+1,z)-h,grade=floor(x,z+1)-h;
      if(rise*rise+grade*grade>.34)continue;
      const bank=flowerBank(x,z),size=hash(a+24,b+512);
      let cluster=noise(x*.047,z*.041);
      if(bank)cluster+=bank*.77*(colonies(x,z)-cluster);
      const tint=.5+.63*noise(x*.091,z*.105)+size*.22;
      const tall=.62+.73*size+.44*cluster;
      const width=step*(1.3+bank*.33);
      // Keep the grass family stable in the 95 m transition zone.
      const wet=bankGrass&&bank>0&&(bank===1||hash(a+273,b+417)<bank);
      const tintArray=wet?greens:hues,n=wet?reeds++:stems++;
      // Meadow grass fills the interstices between the flower groups.
      // Stagger each band and bound jitter only on the gentle turf: no
      // rigid grid, and no pair of merged clumps leaving bare ground.
      let rx=x,rz=z,ry=h;
      if(wet&&h>14&&rise*rise+grade*grade<.068){
        rx+=step*bank*((.5-seed)*.584+((b&1)?.143:-.143));
        rz+=step*bank*(.5-v)*.477;
        ry=floor(rx,rz);
      }
      placePlant(wet?blades:stalks,n*16,rx,ry-.126,rz,width,tall*(shore?.79:1),width,seed*TAU,rise,grade);
      tintArray[3*n]=tint*(.85+cluster*.33);tintArray[3*n+1]=tint*(.65+.51*seed);tintArray[3*n+2]=tint*.77;
      // A few taller stragglers still flower in the grassy gaps between
      // banks. Their heads remain clear of bent blades in the slipstream.
      const scatter=bank*.156*(1.-cluster);
      if(h>794||shore||z>15450||h<7||rise*rise+grade*grade>.14||hash(a+39,b-4)<.93-1.22*cluster-scatter)continue;
      const variation=noise(x*.034+23,z*.032+8);
      const red=smooth(.18,.5,variation);
      const gold=smooth(.18,.03,variation);
      const sun=.8+.56*size;
      colours[3*buds]=sun*(.78+red*.59);colours[3*buds+1]=sun*(.72+gold*.32);colours[3*buds+2]=.62+.38*red;
      const scale=(.56+hash(a+412,b+73)*.71)*(.77+.78*cluster);
      placePlant(flowers,buds*16,x,h-.126,z,scale*1.61,scale+bank*(.215-.196*cluster),scale*1.61,hash(a+63,b-7)*Math.PI);
      // Hash the same float coordinates sent to the GPU, once per root.
      if(!bank||hash(Math.floor(5*flowers[buds*16+12]),Math.floor(5*flowers[buds*16+14])-348)<=1-bank*(1-sampleRate))
        specimen[chosen++]=buds;
      buds++;
    }
    return {grassBox:box(stalks,stems),reedBox:box(blades,reeds),flowerBox:box(flowers,buds),
      stalks:take(stalks,stems*16),hues:take(hues,stems*3),
      reeds:take(blades,reeds*16),greens:take(greens,reeds*3),
      specimens:chosen?specimen.slice(0,chosen):empty,
      flowers:take(flowers,buds*16),colours:take(colours,buds*3)};
  }
  function append(mesh,matrix,color){
    if(!matrix.length)return;
    const n=Math.min(mesh.instanceMatrix.count-mesh.count,matrix.length/16);
    if(n<=0)return;
    mesh.instanceMatrix.array.set(matrix.length===n*16?matrix:matrix.subarray(0,n*16),mesh.count*16);
    mesh.instanceColor.array.set(color.length===n*3?color:color.subarray(0,n*3),mesh.count*3);
    mesh.count+=n;
  }
  // Sparse, stable specimen plants sit among the mass of flowers. Choose
  // them by world position *before* the camera's tile changes. Filling the
  // buffer in tile order would cut off a different row on every crossing.
  function appendNear(tile,centerX,centerZ){
    const {flowers:m,colours:c,specimens}=tile;
    const a=cups.instanceMatrix.array,b=cups.instanceColor.array;
    for(let i=0;i<specimens.length&&cups.count<cups.instanceMatrix.count;i++){
      const j=specimens[i]*16,k=specimens[i]*3;
      const x=m[j+12],z=m[j+14];
      // Visible to 14.6 m, plus the diagonal of a 6 m half-cell.
      if((x-centerX)**2+(z-centerZ)**2>23.5**2)continue;
      const n=cups.count++;
      for(let t=0;t<16;t++)a[n*16+t]=m[j+t];
      for(let t=0;t<3;t++)b[n*3+t]=c[k+t];
    }
  }
  // For one-cell travel, exactly one new tip per row enters the disk.
  // Reuse idle frames to prepare only that leading edge. A reversal or a
  // teleport still takes the normal synchronous path on a cache miss.
  function rim(radius,extra,store,build){
    const ends=new Uint8Array(2*radius+1);
    for(let i=-radius;i<=radius;i++)
      ends[i+radius]=1+Math.min(radius,Math.floor(Math.sqrt((radius+extra)**2-i*i)));
    let next=NaN,cursor=0;
    return function prepare(a,b,xStep,zStep,framesLeft){
      const target=key(a+xStep,b+zStep);
      if(next!==target){next=target;cursor=0;}
      const quota=Math.ceil((ends.length-cursor)/Math.max(1,framesLeft));
      const stop=Math.min(ends.length,cursor+quota);
      for(;cursor<stop;cursor++){
        const i=a+(xStep?xStep*ends[cursor]:cursor-radius);
        const j=b+(zStep?zStep*ends[cursor]:cursor-radius);
        const id=key(i,j);
        if(!store.has(id))store.set(id,build(i,j));
      }
    };
  }
  const nextNear=rim(cells,.35,cache,fill),nextFar=rim(reach,.38,swaths,tuft);
  const batches=cups?[grass,petals,drifts,cups]:[grass,petals,drifts];
  function allocate(m){
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
  }
  batches.forEach(allocate);
  return {
    update(x,y,z){
      const altitude=y-heightAt(x,z);
      const valley=z>7180&&z<15670;
      const visible=altitude<(valley?105:67)&&y<960&&y>1;
      const bank=flowerBank(x,z)>.97;
      petals.visible=visible&&(!bank||altitude<(low?36:69));
      const showGrass=visible&&altitude<(bank?32:67);
      grass.visible=showGrass&&anyPlain;
      if(bankMesh)bankMesh.visible=showGrass&&anyBank;
      drifts.visible=altitude<165&&y<986&&y>1&&valley;
      if(cups)cups.visible=visible&&altitude<18;
      const dx=x-px,dz=z-pz;
      px=x;pz=z;
      if(!drifts.visible&&!visible)return;
      const needNear=showGrass||petals.visible||cups?.visible;
      const a=Math.floor(x/width),b=Math.floor(z/width);
      if(a===previousX&&b===previousZ&&(!needNear||nearReady)){
        if(Math.abs(dx)+Math.abs(dz)>.015){
          const tx=dx?((a+(dx>0?1:0))*width-x)/dx:Infinity;
          const tz=dz?((b+(dz>0?1:0))*width-z)/dz:Infinity;
          const i=tx<tz?Math.sign(dx):0,j=tx<tz?0:Math.sign(dz);
          const left=Math.min(tx,tz);
          if(needNear)nextNear(a,b,i,j,left);
          if(drifts.visible)nextFar(a,b,i,j,left);
        }
        return;
      }
      previousX=a;previousZ=b;
      nearReady=needNear;
      if(cups)cups.count=0;
      if(view){grassList.clear();bankList?.clear();petalList.clear();stripList.clear();cupList?.clear();}
      else for(const batch of batches)batch.count=0;
      for(const id of swaths.keys()){
        const col=Math.round(id/65536);
        if(Math.abs(a-col)>reach+1||Math.abs(b-id+col*65536)>reach+1){
          const tile=swaths.get(id);
          release(tile.matrices);release(tile.tints);
          swaths.delete(id);
        }
      }
      if(drifts.visible)for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
        if(i*i+j*j>(reach+.38)**2)continue;
        const id=key(i+a,j+b);
        let tuftSet=swaths.get(id);
        if(!tuftSet){tuftSet=tuft(i+a,j+b);swaths.set(id,tuftSet);}
        if(view)stripList.push(tuftSet.matrices,tuftSet.tints,tuftSet.bounds);
        else append(drifts,tuftSet.matrices,tuftSet.tints);
      }
      for(const id of cache.keys()){
        const col=Math.round(id/65536);
        if(Math.abs(a-col)>cells+1||Math.abs(b-id+col*65536)>cells+1){
          const tile=cache.get(id);
          release(tile.stalks);release(tile.hues);
          release(tile.reeds);release(tile.greens);
          release(tile.flowers);release(tile.colours);
          cache.delete(id);
        }
      }
      // Keep the closest patches even on hardware with a smaller instance budget.
      const centerX=(a+.5)*width,centerZ=(b+.5)*width;
      anyPlain=anyBank=false;
      if(needNear)for(let r=0;r<=cells;r++){
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          if(Math.max(Math.abs(i),Math.abs(j))!==r||i*i+j*j>(cells+.35)**2)continue;
          const id=key(i+a,j+b);
          let tile=cache.get(id);
          if(!tile){tile=fill(i+a,j+b);cache.set(id,tile);}
          if(tile.stalks.length)anyPlain=true;
          if(tile.reeds.length){
            anyBank=true;
            if(!bankMesh){
              bankMesh=bankGrass();
              allocate(bankMesh);
              batches.push(bankMesh);
              bankList=view?.tiles(bankMesh,33,true);
            }
            if(view)bankList.push(tile.reeds,tile.greens,tile.reedBox);
            else append(bankMesh,tile.reeds,tile.greens);
          }
          if(view){
            grassList.push(tile.stalks,tile.hues,tile.grassBox);
            petalList.push(tile.flowers,tile.colours,tile.flowerBox);
          }else{
            append(grass,tile.stalks,tile.hues);
            append(petals,tile.flowers,tile.colours);
          }
          if(cupList){
            if(r<=3&&tile.specimens.length)cupList.push(tile.flowers,tile.colours,tile.flowerBox,tile.specimens);
          }else if(cups&&r<=2)appendNear(tile,centerX,centerZ);
        }
      }
      grass.visible=showGrass&&anyPlain;
      if(bankMesh)bankMesh.visible=showGrass&&anyBank;
      if(!view)for(const mesh of batches){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
      }
      return true;
    },
    dispose(){cache.clear();swaths.clear();spare.length=retained=0;}
  };
}

// Intersect at the roots to retain a flower silhouette even from the side.
export function sprays(arc=false){
  const geometry=new T.BufferGeometry(),p=[],uv=[],idx=[];
  const steps=arc?4:1;
  for(let k=0;k<2;k++){
    const angle=arc?k*2.157:k*1.48,co=Math.cos(angle),si=Math.sin(angle);
    for(let j=0;j<2;j++)for(let i=0;i<=steps;i++){
      const s=i/steps-.5,a=p.length/3;
      const x=arc?s*.78:s,z=arc?(.12-.16*k-.053*Math.cos(s*8.37)):.0;
      const height=arc?.77+.21*Math.sin(3.531*i+1.24*k)+.23*(1.-Math.abs(s)):(k?.88:1);
      p.push(x*co+(.11*j-z)*si,j*height-.037,x*si+(-.11*j+z)*co);
      uv.push(i/steps,j);
      if(j&&i)idx.push(a-steps-2,a-steps-1,a-1,a-1,a-steps-1,a);
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(idx);return geometry;
}

// A single mipmapped strip of seed heads and poppies fills the air between
// individual close-up blades and the tinted ground. All patches use the same
// deterministic, locally drawn atlas; no additional downloads.
export function fieldStrip(){
  const c=document.createElement('canvas');
  c.width=768;c.height=192;
  const ctx=c.getContext('2d');
  const rng=randomSeed(6524);
  for(let j=0;j<3;j++){
    for(let i=0;i<560;i++){
      const x=rng()*768,y=52+63*rng()+j*13,lean=36*rng()-6;
      const dark=j===2;
      ctx.fillStyle=dark?['#667610','#919625','#505f13'][i%3]:['#c3b439','#98ac32','#82961f'][i%3];
      ctx.beginPath();ctx.moveTo(x-4,192);ctx.lineTo(x+lean,y);
      ctx.lineTo(x+4,192);ctx.fill();
    }
    for(let i=0;i<92;i++){
      const x=13+rng()*742,y=20+59*rng()+j*22+15*Math.sin(x*.043);
      const r=3+rng()*6;
      ctx.strokeStyle='#728524';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(x-13,192);ctx.quadraticCurveTo(x+4,y+42,x,y);ctx.stroke();
      ctx.fillStyle=['#ab1131','#d55327','#e61c14','#f64e19','#8c1014'][i%5];
      for(let v=0;v<4;v++){
        ctx.beginPath();
        ctx.ellipse(x+Math.cos(v*1.57)*r*.55,y+Math.sin(v*1.57)*r*.38,r*.69,r*.5,v*.91,0,Math.PI*2);
        ctx.fill();
      }
      ctx.fillStyle=i%5?'#630714':'#ffc345';ctx.beginPath();ctx.arc(x,y,r*.24,0,Math.PI*2);ctx.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Narrow, curved grass silhouettes fill gaps between individual bent blades.
// Tip colours stay in the texture; the shared gust supplies their backlight.
export function grassTuft(){
  const c=document.createElement('canvas');
  c.width=384;c.height=160;
  const ctx=c.getContext('2d'),rng=randomSeed(833);
  for(let row=0;row<3;row++){
    for(let i=0;i<150;i++){
      const x=rng()*c.width;
      const y=153-(1-Math.pow((x-192)/198,2))*(62+rng()*88)*(1-row*.15);
      const w=1+rng()*3,dx=(rng()-.63)*81;
      const ramp=ctx.createLinearGradient(x,160,x,y);
      ramp.addColorStop(0,'#202509');
      ramp.addColorStop(.48,['#526218','#5f7311','#66701a'][row]);
      ramp.addColorStop(1,['#afc036','#dacc41','#a3b52e','#749a21'][i%4]);
      ctx.fillStyle=ramp;
      ctx.beginPath();ctx.moveTo(x-w,160);
      ctx.quadraticCurveTo(x+dx*.25-w,103+y*.27,x+dx,y);
      ctx.quadraticCurveTo(x+dx*.25+w,103+y*.27,x+w,160);
      ctx.fill();
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

// Each sheaf fans out from one fixed root. Using a single point at the
// base avoids a long hard seam where a broad sheet crosses a slope.
// Two folded blades provide a genuine silhouette between the fine tips.
// Plant IDs choose the sweep in the vertex shader, never screen position.
export function riverGrass(count=18){
  const p=[],uv=[],color=[],idx=[],r=randomSeed(921);
  for(let i=0;i<count;i++){
    const a=2.39996*i,arm=Math.sqrt((i+.45)/count)*(.434+.121*r());
    const x=arm*Math.cos(a),z=arm*Math.sin(a),yaw=a+.12+r()*2.32;
    const broad=i%5===3;
    const u=Math.cos(yaw),v=Math.sin(yaw),w=(broad?.279:.189)+.102*r(),h=(broad?.432:.57)+(broad?.317:.60)*r();
    const taper=(r()-.5)*.498,lean=(r()-.41)*(broad?.504:.321);
    const base=p.length/3;
    p.push(x,0,z);uv.push(1.5+i%4,.014);color.push(.56,.73,.64);
    for(const side of [-1,1]){
      const d=w*side;
      p.push(x+u*d-v*lean,h*(1.+side*taper),z+v*d+u*lean);
      // Whole part is the atlas offset, fractional part is local u.
      uv.push(1+(i%4)+.5+(i%2?side:-side)*.485,.986);
      color.push(.81+.26*r(),.85+.16*r(),.85);
    }
    idx.push(base,base+1,base+2);
  }
  for(let i=0;i<2;i++){
    const x=r()-.5,z=r()-.5,base=p.length/3;
    const u=Math.cos(2.4*i),v=Math.sin(2.4*i),h=.57+.38*r();
    for(let j=0;j<3;j++)for(const side of j===2?[0]:[-1,1]){
      const w=(j?.002:.0036)*side,lean=.025*j*j;
      p.push(x+u*w-v*lean,h*j*.5,z+v*w+u*lean);
      uv.push(-1,j*.5);
      const strength=.053+.176*j;
      color.push(strength*.82,strength,.057);
    }
    idx.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4);
  }
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',p,3],['color',color,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);
  const c=document.createElement('canvas');c.width=512;c.height=384;
  const ctx=c.getContext('2d');
  for(let quadrant=0;quadrant<4;quadrant++){
    ctx.save();ctx.translate((quadrant%2)*256,(quadrant>>1)*192);
    const sweep=[-68,33,-39,65][quadrant];
    // Dark undergrowth, sun-facing stems and scattered awns at the edge.
    // Guard bands prevent the neighbouring cell bleeding into the mip.
    for(let j=0;j<3;j++){
      const layers=49-6*j;
      for(let i=0;i<layers;i++){
        const t=(i+r())/layers;
        const x=128+23*(t-.5)+7*(r()-.5);
        const tuft=1.-.28*(2*t-1)**2;
        const h=(77+105*r())*(1.-.18*j)*tuft*(.93+.075*Math.sin(14.3*t+quadrant));
        const y=185-h;
        const tip=x+((t-.5)*1.026+sweep*.0017)*h;
        const dx=x+.59*(tip-x)-sweep*.22+12*(r()-.5),dy=y+h*(.28+r()*.17);
        const w=(1.39+2.64*r())*tuft*(.95+.24*j);
        const ramp=ctx.createLinearGradient(x,187,tip,y);
        ramp.addColorStop(0,'#394c2c');
        ramp.addColorStop(.46,['#627837','#5f722f','#566837'][j]);
        ramp.addColorStop(1,['#b9ba66','#9fb453','#e1c979','#8baa5e','#86a04f'][(i+quadrant)%5]);
        ctx.fillStyle=ramp;
        ctx.beginPath();ctx.moveTo(x-w,187);
        ctx.quadraticCurveTo(dx-w*.61,dy,tip,y);
        ctx.quadraticCurveTo(dx+w*.61,dy,x+w,187);ctx.fill();
        if(!j&&i%23===0&&tip>20&&tip<236&&y>19){
          const slope=.27*(tip-dx);
          ctx.strokeStyle=i%2?'#c6b773':'#e8d9a4';ctx.lineWidth=1.2;
          ctx.beginPath();ctx.moveTo(tip,y+2);
          ctx.quadraticCurveTo(tip+slope*.61,y-7,tip+slope,y-12);ctx.stroke();
          for(let k=0;k<5;k++){
            ctx.fillStyle=k%2?'#dcbd66':'#f6e3aa';
            ctx.beginPath();ctx.ellipse(tip+.16*k*slope+1.4*(k%2?1:-1),y-k*2.18,.98,2.91,
              Math.atan2(slope+(k%2?4:-4),12),0,TAU);ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return {geometry:g,texture};
}
