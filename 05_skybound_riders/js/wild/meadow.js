// The player moves over 12 m flower patches. Only new patches sample the underlying
// terrain. Matrices in still-visible patches are reused across camera moves.
import * as T from '../../vendor/three/three.module.js';
import {plantBox} from './canopy-view.js?v=r54-grove';
import {hash,noise,smooth,TAU,randomSeed} from '../math.js?v=r54-world';
import {heightAt,falls} from './land.js?v=r54-world';
import {colonies,flowerBank} from './meadow-bloom.js?v=r54-world';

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

export function meadowStream(grass,petals,drifts,quality,cups,floor=heightAt,view=null){
  const low=quality==='low',high=quality==='high';
  const cells=low?3:high?6:5;
  const density=low?7:high?11:9;
  const width=12,step=width/density;
  const cache=new Map();
  const grassList=view?.tiles(grass),petalList=view?.tiles(petals),stripList=view?.tiles(drifts);
  const box=(m,n)=>view&&n?plantBox(new Float64Array(7),0,m,0,n*16):null;
  const limit=density*density;
  const stalks=new Float32Array(limit*16),hues=new Float32Array(limit*3);
  const flowers=new Float32Array(limit*16),colours=new Float32Array(limit*3);
  const matrices=new Float32Array(64),tints=new Float32Array(12);
  const empty=new Float32Array(0);
  const take=(a,n)=>n?a.slice(0,n):empty;
  const key=(x,z)=>x*65536+z;
  let previousX,previousZ;
  const reach=low?9:high?14:12;
  const swaths=new Map();
  function tuft(ix,iz){
    let count=0;
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const u=ix*2+i,v=iz*2+j;
      const x=(u+hash(u+3,v)) * 6,z=(v+hash(v+33,u))*6;
      if(z<7400||z>15450)continue;
      const y=heightAt(x,z);
      if(y<13||y>838)continue;
      const pitch=(heightAt(x+4,z)-y)*.25,roll=(heightAt(x,z+4)-y)*.25;
      // Long mid-distance patches must hug a flat meadow. No flower cards
      // in the foam of the upper river, on a cliff or on the intertidal sand.
      if(pitch*pitch+roll*roll>.078)continue;
      const valley=flowerBank(x,z);
      let cluster=noise(x*.031,z*.028);
      if(valley)cluster+=valley*.83*(colonies(x,z)-cluster);
      const size=hash(u+443,v);
      const amount=smooth(.20,.64,cluster);
      const w=5.2+size*2.85;
      placePlant(matrices,count*16,x,y-.27,z,w*(1+valley*.35),.86+cluster*.53+size*.31,w,hash(v,u)*Math.PI,pitch,roll);
      tints[3*count]=.66+amount*.47;tints[3*count+1]=.72+size*.67;tints[3*count+2]=amount;
      count++;
    }
    return {bounds:box(matrices,count),matrices:take(matrices,count*16),tints:take(tints,count*3)};
  }
  function fill(ix,iz){
    let stems=0,buds=0;
    for(let i=0;i<density;i++)for(let j=0;j<density;j++){
      const a=ix*density+i,b=iz*density+j,seed=hash(a-146,b);
      const x=(a+seed)*step,z=(b+hash(b+212,a))*step;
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
      const width=step*(1.3+bank*.27);
      placePlant(stalks,stems*16,x,h-.126,z,width,tall*(shore?.79:1),width,seed*TAU,rise,grade);
      hues[3*stems]=tint*(.85+cluster*.33);hues[3*stems+1]=tint*(.65+.51*seed);hues[3*stems+2]=tint*.77;
      stems++;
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
      buds++;
    }
    return {grassBox:box(stalks,stems),flowerBox:box(flowers,buds),
      stalks:take(stalks,stems*16),hues:take(hues,stems*3),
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
  const specimenRate=low?.53:high?.347:.528;
  function appendNear(tile,centerX,centerZ){
    const {flowers:m,colours:c}=tile;
    const a=cups.instanceMatrix.array,b=cups.instanceColor.array;
    for(let j=0,k=0;j<m.length&&cups.count<cups.instanceMatrix.count;j+=16,k+=3){
      const x=m[j+12],z=m[j+14];
      // Visible to 14.6 m, plus the diagonal of a 6 m half-cell.
      if((x-centerX)**2+(z-centerZ)**2>23.5**2)continue;
      if(hash(Math.floor(5*x),Math.floor(5*z)-348)>specimenRate)continue;
      const n=cups.count++;
      for(let t=0;t<16;t++)a[n*16+t]=m[j+t];
      for(let t=0;t<3;t++)b[n*3+t]=c[k+t];
    }
  }
  const batches=cups?[grass,petals,drifts,cups]:[grass,petals,drifts];
  for(const m of batches){
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);
    m.instanceColor.setUsage(T.DynamicDrawUsage);
  }
  return {
    update(x,y,z){
      const altitude=y-heightAt(x,z);
      const valley=z>7180&&z<15670;
      const visible=altitude<(valley?105:67)&&y<960&&y>1;
      const bank=flowerBank(x,z)>.97;
      petals.visible=visible&&(!bank||altitude<(low?36:69));
      grass.visible=visible&&altitude<(bank?32:67);
      drifts.visible=altitude<165&&y<986&&y>1&&valley;
      if(cups)cups.visible=visible&&altitude<18;
      if(!drifts.visible&&!visible)return;
      const a=Math.floor(x/width),b=Math.floor(z/width);
      if(a===previousX&&b===previousZ)return;
      previousX=a;previousZ=b;
      if(cups)cups.count=0;
      if(view){grassList.clear();petalList.clear();stripList.clear();}
      else petals.count=grass.count=drifts.count=0;
      for(const id of swaths.keys()){
        const col=Math.round(id/65536);
        if(Math.abs(a-col)>reach+1||Math.abs(b-id+col*65536)>reach+1)swaths.delete(id);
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
        if(Math.abs(a-col)>cells+1||Math.abs(b-id+col*65536)>cells+1)cache.delete(id);
      }
      // Keep the closest patches even on hardware with a smaller instance budget.
      const centerX=(a+.5)*width,centerZ=(b+.5)*width;
      const core=flowerBank(centerX,centerZ)>.5;
      for(let r=0;r<=cells;r++){
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          if(Math.max(Math.abs(i),Math.abs(j))!==r||i*i+j*j>(cells+.35)**2)continue;
          const id=key(i+a,j+b);
          let tile=cache.get(id);
          if(!tile){tile=fill(i+a,j+b);cache.set(id,tile);}
          if(view){
            grassList.push(tile.stalks,tile.hues,tile.grassBox);
            petalList.push(tile.flowers,tile.colours,tile.flowerBox);
          }else{
            append(grass,tile.stalks,tile.hues);
            append(petals,tile.flowers,tile.colours);
          }
          if(cups&&r<=2){
            if(core)appendNear(tile,centerX,centerZ);
            else append(cups,tile.flowers,tile.colours);
          }
        }
      }
      if(!view)for(const mesh of batches){
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
      }
      return true;
    },
    dispose(){cache.clear();swaths.clear();}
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

// Short, bent fans spread over the patch. Broad, straight crossed planes
// form conspicuous X shapes directly under a chase camera during a pass.
export function riverGrass(){
  const p=[],uv=[],color=[],idx=[],r=randomSeed(921);
  for(let i=0;i<7;i++){
    const a=2.39996*i,arm=i?.223+.29*r():.04;
    const x=arm*Math.cos(a),z=arm*Math.sin(a),yaw=a+1.83+r()*.62;
    const u=Math.cos(yaw),v=Math.sin(yaw),w=.225+.112*r(),h=.62+.44*r();
    const base=p.length/3;
    for(let j=0;j<2;j++)for(const side of [-1,1]){
      const d=w*side*(1.+.27*j),tip=.081*j;
      p.push(x+u*d-v*tip,h*j,z+v*d+u*tip);
      uv.push((i%2?side:-side)*.5+.5,j);
      color.push(.72+.16*r(),.84+.19*r(),.75);
    }
    idx.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  for(let i=0;i<2;i++){
    const x=r()-.5,z=r()-.5,base=p.length/3;
    const u=Math.cos(2.4*i),v=Math.sin(2.4*i),h=.57+.38*r();
    for(let j=0;j<3;j++)for(const side of j===2?[0]:[-1,1]){
      const w=(j?.006:.009)*side,lean=.024*j*j;
      p.push(x+u*w-v*lean,h*j*.5,z+v*w+u*lean);
      uv.push(-1,j*.5);
      const strength=.054+.193*j;
      color.push(strength*.72,strength,.025);
    }
    idx.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4);
  }
  const g=new T.BufferGeometry();
  for(const [key,data,n] of [['position',p,3],['color',color,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);
  const c=document.createElement('canvas');c.width=256;c.height=192;
  const ctx=c.getContext('2d');
  for(let i=0;i<168;i++){
    const x=128+(r()+r()-1)*89;
    const y=186-(71+r()*110)*(1.-.57*Math.abs(x-128)/90);
    const dx=(x-128)*.41+37*(r()-.69),w=.68+2.04*r();
    const gradient=ctx.createLinearGradient(x,192,x,y);
    gradient.addColorStop(0,'#222d0d');
    gradient.addColorStop(.47,['#505c14','#415417','#657720'][i%3]);
    gradient.addColorStop(1,['#a5b840','#c7ad31','#9ab22a','#809c1a'][i%4]);
    ctx.fillStyle=gradient;
    ctx.beginPath();ctx.moveTo(x-w,192);
    ctx.quadraticCurveTo(x+dx*.22-w,124+.31*y,x+dx,y);
    ctx.quadraticCurveTo(x+dx*.22+w,119+.31*y,x+w,192);
    ctx.fill();
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return {geometry:g,texture};
}
