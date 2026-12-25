// Shared building blocks of the eye-level stages: kerbs along the walkable outline and card foliage.
import * as T from '../../vendor/three/three.module.min.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI;
export function rng(s){return()=>(s=(s*1664525+1013904223)>>>0)/4294967296;}

export const area=ring=>ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p.x*q.y-q.x*p.y;},0)/2;
export const inRing=(x,z,ring)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.y>z)!==(b.y>z)&&x<(b.x-a.x)*(z-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;};
// Outward from the walkable side, for either ring.
export function normals(ring,away){
  const sign=(area(ring)>0?1:-1)*away,n=ring.length;
  return ring.map((p,i)=>{const a=ring[(i+n-1)%n],b=ring[(i+1)%n],e=new T.Vector2(p.y-a.y,a.x-p.x).normalize(),f=new T.Vector2(b.y-p.y,p.x-b.x).normalize(),m=e.add(f).normalize();const k=1/Math.max(.55,Math.abs(m.dot(f)));return m.multiplyScalar(sign*Math.min(1.5,k));});
}
export function strip(ring,away,rows){
  // rows: [offset, height, v]; consecutive rows make one band along the ring
  const N=normals(ring,away),pos=[],nor=[],uv=[],idx=[];const flip=(area(ring)>0)===(away>0);
  for(let r=1;r<rows.length;r++){
    const [o0,h0,v0]=rows[r-1],[o1,h1,v1]=rows[r];let u=0;const start=pos.length/3;
    const slope=new T.Vector2(o1-o0,h1-h0).normalize();
    for(let i=0;i<=ring.length;i++){
      const p=ring[i%ring.length],n=N[i%ring.length];
      if(i)u+=p.distanceTo?p.distanceTo(ring[i-1]):Math.hypot(p.x-ring[i-1].x,p.y-ring[i-1].y);
      pos.push(p.x+n.x*o0,h0,p.y+n.y*o0,p.x+n.x*o1,h1,p.y+n.y*o1);uv.push(u/3.4,v0,u/3.4,v1);
      const nn=new T.Vector3(-n.x*slope.y,slope.x,-n.y*slope.y).normalize();for(let k=0;k<2;k++)nor.push(nn.x,nn.y,nn.z);
      if(i<ring.length){const a=start+i*2;flip?idx.push(a,a+2,a+1,a+1,a+2,a+3):idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
export const dark=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4));return g;};
export const shapeOf=(ring,holes=[])=>{const s=new T.Shape(ring.map(p=>new T.Vector2(p.x,-p.y)));s.holes=holes.map(h=>new T.Path(h.map(p=>new T.Vector2(p.x,-p.y))));const g=new T.ShapeGeometry(s);g.rotateX(-PI/2);return dark(g);};

// ---- foliage ----------------------------------------------------------------
export const CELL={blossom:[0,0],leaf:[1,0],white:[2,0],pink:[0,1],grass:[1,1],wist:[2,1]};
export function cards(list){
  // list: {at:Vector3, n:Vector3, size, cell, roll, sway, occ}
  const pos=[],nor=[],uv=[],corner=[],card=[],idx=[];
  for(const c of list){
    const [cx,cy]=CELL[c.cell],k=pos.length/3,co=Math.cos(c.roll||0),si=Math.sin(c.roll||0);
    for(const [x,y] of[[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(c.at.x,c.at.y,c.at.z);nor.push(c.n.x,c.n.y,c.n.z);corner.push(x*co-y*si,x*si+y*co);card.push(c.size,c.sway??.12,c.occ??1);
      uv.push((cx+(x*.5+.5)*.988+.006)/3,1-(cy+(.5-y*.5)*.988+.006)/2);
    }
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const g=new T.BufferGeometry();
  for(const [n,a,s] of[['position',pos,3],['normal',nor,3],['uv',uv,2],['corner',corner,2],['card',card,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));
  g.setIndex(idx);return g;
}
export function canopy(seed,cell,blobs,perBlob,size){
  const r=rng(seed),list=[];
  for(const [x,y,z,R] of blobs)for(let i=0;i<perBlob;i++){
    const t=(i+.5)/perBlob,ph=Math.acos(1-1.75*t),a=i*2.39996+r()*.5,n=new T.Vector3(Math.sin(ph)*Math.cos(a),Math.cos(ph),Math.sin(ph)*Math.sin(a));
    const at=new T.Vector3(x,y,z).addScaledVector(n,R*(.72+r()*.3)),out=at.clone().sub(new T.Vector3(0,blobs[0][1]-1.4,0)).normalize().lerp(n,.55).normalize();
    list.push({at,n:out,size:size*(.8+r()*.45),cell,roll:r()*6.28,sway:.10+r()*.10,occ:Math.max(.12,Math.min(1,.42+.62*n.y+r()*.12))});
  }
  return cards(list);
}
export function trunk(limbs){
  // limbs: arrays of [x,y,z,r]
  const parts=limbs.map(l=>{
    const pos=[],uv=[],idx=[],S=7;let v=0;
    l.forEach(([x,y,z,r],i)=>{if(i)v+=Math.hypot(x-l[i-1][0],y-l[i-1][1],z-l[i-1][2]);for(let k=0;k<=S;k++){const a=k/S*2*PI,w=r*(1+.16*Math.sin(a*3+i*1.7));pos.push(x+Math.cos(a)*w,y,z+Math.sin(a)*w);uv.push(k/S,v*.35);}
      if(i<l.length-1)for(let k=0;k<S;k++){const q=i*(S+1)+k;idx.push(q,q+S+1,q+1,q+1,q+S+1,q+S+2);}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return dark(g);
  });
  return mergeGeometries(parts);
}
export function barkTexture(){
  const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),r=rng(77);
  g.fillStyle='#8a5a4a';g.fillRect(0,0,128,256);
  for(let i=0;i<260;i++){const x=r()*128,y=r()*256,h=14+r()*50;g.strokeStyle=['#6b4039','#a5705a','#543230','#bd8a6c'][i%4];g.globalAlpha=.55;g.lineWidth=1+r()*3;for(const dx of[-128,0,128]){g.beginPath();g.moveTo(x+dx,y);g.quadraticCurveTo(x+dx+r()*10-5,y+h/2,x+dx+r()*4-2,y+h);g.stroke();}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}

// ---- ready-made plants ------------------------------------------------------
const cherryLimbs=[[[0,-.2,0,.52],[.05,.9,.02,.34],[-.05,2.0,.1,.27],[.1,3.1,.05,.22]],[[.05,1.8,.05,.2],[1.2,3.2,.3,.14],[2.3,4.3,.5,.07]],[[-.02,2.1,.1,.2],[-1.2,3.3,-.3,.13],[-2.3,4.2,-.6,.06]],[[.1,3.0,.05,.19],[.2,4.4,-.8,.1],[.3,5.4,-1.4,.05]],[[.05,2.6,.05,.16],[-.3,3.7,1.2,.1],[-.5,4.6,1.9,.05]]];
const greenLimbs=[[[0,-.2,0,.50],[0,1.0,0,.32],[.1,2.4,0,.26],[0,4.6,.1,.12]],[[.05,2.2,0,.18],[1.2,3.6,.4,.08]],[[.05,2.4,0,.18],[-1.2,3.8,-.4,.08]]];
const cherryTop=()=>canopy(3,'blossom',[[0,5.6,0,2.0],[2.4,4.7,.5,1.55],[-2.4,4.6,-.6,1.6],[.3,5.3,-2.0,1.5],[-.5,4.9,2.1,1.55],[1.5,6.4,1.0,1.3],[-1.3,6.3,.8,1.35]],15,1.12);
const greenTop=()=>canopy(9,'leaf',[[0,6.3,0,2.2],[1.8,4.9,.6,1.7],[-1.8,4.9,-.6,1.7],[.2,5.0,-1.8,1.6],[-.3,4.7,1.8,1.6],[0,8.0,.2,1.4]],15,1.15);
export const cherryTree=()=>({trunk:trunk(cherryLimbs),top:cherryTop()});
export const greenTree=()=>({trunk:trunk(greenLimbs),top:greenTop()});
export const bush=(cell,seed)=>{const q=rng(seed),l=[];for(let i=0;i<7;i++){const a=i*2.4,R=i?.42:0;l.push({at:new T.Vector3(Math.cos(a)*R,.40+(i?0:.16)+q()*.1,Math.sin(a)*R),n:new T.Vector3(Math.cos(a)*(i?.6:0),1,Math.sin(a)*(i?.6:0)).normalize(),size:.50+q()*.14,cell,roll:(q()-.5)*.9,sway:.05,occ:.45+q()*.55});}return cards(l);};
