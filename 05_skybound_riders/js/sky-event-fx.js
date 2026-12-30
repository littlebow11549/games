import * as T from '../vendor/three/three.module.js';
import {artPreview} from './emblem-mode.js?v=r56-art';
import {makeMeteor} from './meteor.js?v=r56-art';
import {TAU,clamp,smooth,disposeTree} from './math.js?v=r54-world';

// In-world enamel signs. Each outline, bevel, inlaid glyph and highlight is
// baked into a single coloured mesh. No text textures, lights or post passes.
function sign(kind,low){
  const xyz=[],rgb=[],c=new T.Color();
  const ink=0x092442,white=0xfffee3;
  const gold=kind==='magnet'||kind==='comet'||kind==='lantern';
  const accent=gold?0xffae31:kind==='kite'?0xf57aca:0x1eead8;
  const shade=gold?0xc95122:kind==='kite'?0x861863:0x1071ae;
  function tri(a,b,d,color,aa=1,ab=aa,ad=aa){
    xyz.push(...a,...b,...d);c.setHex(color);
    for(const opacity of [aa,ab,ad])rgb.push(c.r,c.g,c.b,opacity);
  }
  function flare(x,y,r){
    const z=.07;
    for(const s of [-1,1]){
      tri([x,y-.12*r,z],[x+s*r,y,z],[x,y+.12*r,z],white,.9,0,.9);
      tri([x-.14*r,y,z],[x,y+s*.68*r,z],[x+.14*r,y,z],white,1,0,1);
    }
  }
  function gem(x,y,w,h,z=0){
    const a=[x,y+h,z],b=[x+w,y,z],d=[x,y-h,z],l=[x-w,y,z],p=[x,y,z+w*.6];
    tri(a,b,p,white);tri(b,d,p,accent);tri(d,l,p,shade);tri(l,a,p,accent);
  }
  function rail(points,size,color){
    for(let i=1;i<points.length;i++){
      const [x,y,z=0]=points[i-1],[u,v,w=0]=points[i];
      const k=size/Math.hypot(x-u,y-v),a=(y-v)*k,b=(u-x)*k;
      const p=[x+a,y+b,z],q=[x-a,y-b,z],r=[u+a,v+b,w],s=[u-a,v-b,w];
      tri(p,q,r,color);tri(q,s,r,color);
    }
  }
  function ribbon(points,width){
    rail(points,width,ink);rail(points,width*.74,accent);rail(points,width*.29,white);
  }
  if(['wind','shield','magnet'].includes(kind)){
    const wind=kind==='wind',n=wind?(low?32:48):8;
    const path=(k,r,z=0)=>[Math.cos(k*TAU/n)*r,Math.sin(k*TAU/n)*r,z];
    for(let i=0;i<n;i++){
      const point=(r,z)=>[path(i,r,z),path(i+1,r,z)];
      const band=(a,b,color,inA=1,outA=1)=>{
        tri(...a,b[0],color,inA,inA,outA);tri(...b,a[1],color,outA,outA,inA);
      };
      // Diffuse inner and outer refraction, drawn once with the metal rim.
      band(point(.72,-.08),point(.96,0),accent,0,.37);
      band(point(1.09,0),point(1.25,-.04),accent,.52,0);
      band(point(.95,0),point(1.1,0),ink);
      band(point(.97,0),point(1.03,.056),i%n<n*.42?white:accent);
      band(point(1.03,.056),point(1.08,0),shade);
      band(point(.985,.018),point(1.005,.035),white);
      if(wind&&i%4<2)band(point(1.13,0),point(1.17,-.13),accent);
    }
    for(const s of [-1,1]){
      flare(-.73*s,.73*s,.49);
      gem(1.2*s,.4*s,.043,.09);
    }
    if(wind){
      for(const i of [-1,1])for(let j=0;j<3;j++){
        const y=.19-j*.14;
        tri([i*1.03,y,0],[i*(1.74-.18*j),y+.27,-.32],[i*1.07,y-.12,.09],j===1?white:accent);
      }
    }else if(kind==='shield'){
      ribbon([[-.3,1.36],[0,1.48],[.3,1.36],[.23,1.1],[0,.92],[-.23,1.1],[-.3,1.36]],.073);
      gem(0,1.21,.13,.19);
    }else{
      ribbon([[-.235,1.47],[-.235,1.14],[-.13,1.03],[.13,1.03],[.235,1.14],[.235,1.47]],.1);
    }
  }else if(kind==='comet'){
    for(let i=-1;i<=1;i++){
      const point=(j,side)=>{
        const k=j/8;
        return [k*(2.06-.39*Math.abs(i)),i*.22+.6*k*k+side*(1-k)*.155,-1.3*k];
      };
      for(let j=0;j<8;j++){
        const a=point(j,-1),b=point(j,1),c=point(j+1,-1),d=point(j+1,1);
        const alpha=1-j/8,ink=i?accent:white;
        tri(a,b,c,ink,alpha,alpha,alpha-.125);tri(b,c,d,ink,alpha,alpha-.125,alpha-.125);
      }
    }
    for(let i=0;i<10;i++){
      const point=(k,r)=>[Math.sin(k*TAU/10)*r,Math.cos(k*TAU/10)*r,0];
      const a=point(i,i%2?.32:.78),b=point(i+1,i%2?.78:.32);
      tri(a,b,[0,0,.54],i%2?accent:shade);
      tri(a,b,[a[0]*1.14+b[0]*.12,a[1]*1.14+b[1]*.12,0],ink);
    }
    gem(0,0,.24,.31,.55);
    gem(1.09,-.29,.11,.19);
    flare(-.42,.23,.58);flare(1.52,.52,.26);
  }else if(kind==='kite'){
    for(const [x,y,r] of [[0,0,1],[.62,.23,.47],[.76,-.2,.35]]){
      const a=[x,y+.51*r,0],b=[x+.69*r,y+.29*r,-.14],p=[x-.14*r,y,.14],d=[x+.14*r,y-.57*r,0];
      tri(a,b,p,white);tri(p,b,d,accent);tri(a,p,[x-.51*r,y+.02*r,-.15],accent);
      tri([x-.51*r,y+.02*r,-.15],p,d,shade);
      rail([d,[x+.54*r,y-.72*r,-.39],[x+.76*r,y-.62*r,-.81]],.041*r,white);
    }
  }else if(kind==='lantern'){
    rail([[0,.07],[0,-.6]],.12,ink);
    gem(0,0,.36,.5);
    ribbon([[-.52,.25],[0,.7],[.52,.25]],.088);
    for(const i of [-1,0,1])gem(i*.18,-.57+Math.abs(i)*.14,.048,.22);
    flare(.16,.23,.33);
  }else if(kind==='boost'){
    for(const i of [-1,1])for(let j=0;j<3;j++){
      const x=i*(1.25-.16*j),z=j*.91;
      ribbon([[x+i*.42,.18,z],[x,0,z-.44],[x+i*.42,-.18,z]],.078);
    }
  }else{
    for(let i=-1;i<=1;i++)ribbon([[-1.45,i*.38,-i],[-.69,i*.38+.22,-i],[0,i*.38,-i],
      [.69,i*.38+.22,-i],[1.45,i*.38,-i]],.077);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
  g.computeBoundingSphere();
  return g;
}

export function makeEventFx(scene,events,quality,celestial=artPreview){
  const root=new T.Group(),marks={};
  const meteor=celestial?makeMeteor(quality):null;
  root.name='Sky opportunities';root.visible=false;
  scene.add(root);
  for(const name of ['wind','comet','shield','magnet','boost','kite','lantern','skim']){
    if(name==='comet'&&meteor){
      root.add(meteor.mesh);
      continue;
    }
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
      toneMapped:false,transparent:true,depthWrite:false,forceSinglePass:true});
    const m=new T.Mesh(sign(name,quality==='low'),material);
    m.name='sky-'+name;marks[name]=m;root.add(m);m.visible=false;
  }
  function update(f,camera,reduced,danger){
    const e=events.active;
    if(meteor&&(e?.kind==='comet'||!e)){
      root.visible=meteor.update(e,events.cometHit,f,camera,reduced,danger);
      if(root.visible)for(let i=0;i<root.children.length;i++){
        const child=root.children[i];
        if(child!==meteor.mesh)child.visible=false;
      }
      return;
    }
    root.visible=!!e&&!danger&&!f.edgeWarning&&!f.hit;
    if(!root.visible)return;
    const age=e.duration-e.left;
    const alpha=smooth(0,.27,age)*smooth(0,.37,e.left);
    for(const child of root.children)child.visible=false;
    if(e.targets.length){
      for(let i=0;i<e.targets.length;i++){
        const p=e.targets[i],m=marks[e.kind==='fork'?(i?'magnet':'shield'):e.kind];
        m.position.set(p.x,p.y,p.z);
        m.rotation.set(0,-p.yaw,0);
        m.scale.setScalar(p.r);
        if(e.kind==='comet')m.scale.x*=e.sign;
        // Fade in the last metres so the pilot cannot fly into a full-screen glyph.
        const d=m.position.distanceTo(camera.position)/p.r;
        m.material.opacity=alpha*smooth(.6,1.84,d);
        m.visible=m.material.opacity>0;
      }
      return;
    }
    // These are motion cues, not collision targets. Stay beside the current
    // flight line even as a bank, boost or dive changes the rider's course.
    const m=marks[e.kind],kite=e.kind==='kite',lamp=e.kind==='lantern',skim=e.kind==='skim';
    const distance=clamp(62+f.speed*.31,62,180);
    const bob=reduced?0:.012*Math.sin(age*4.7);
    const x=lamp?-.151:kite?e.sign*.158:0;
    const y=lamp?e.sign*.135+bob:kite ? .114+bob : skim ? -.105 : 0;
    const s=Math.sin(f.track),c=Math.cos(f.track),cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
    const depth=distance*(cp-sp*y);
    m.position.set(f.x+s*depth+c*x*distance,f.y+distance*(sp+cp*y),f.z-c*depth+s*x*distance);
    if(skim)m.position.y=Math.max(f.skim.level+1.9,m.position.y);
    m.rotation.set(f.pitch,-f.track,kite?-e.sign*.3:0,'YXZ');
    m.scale.setScalar(distance*(kite||lamp ? .102 : skim ? .14 : .112)*(1-.18*e.progress));
    if(kite)m.scale.x*=-e.sign;
    if(lamp)m.scale.y*=e.sign;
    m.material.opacity=alpha*(.86+.14*e.progress);
    m.visible=true;
  }
  return {root,update,dispose(){disposeTree(root);}};
}
