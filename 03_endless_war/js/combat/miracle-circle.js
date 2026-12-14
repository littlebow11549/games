import * as THREE from 'three';
import { SCREEN } from './screen-light.js';

// One transparent decal, generated only on the first miracle. World depth
// keeps the filigree underneath the party and behind solid scenery.
function stainedGlass() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'), tau=2*Math.PI;
  c.translate(512,512);
  c.lineJoin=c.lineCap='round';
  const ivory='#fff5cc', gold='#ffbe51', lilac='#e9caff', ink='#331b67';
  const paint=(p,stroke,width,fill)=>{
    if(fill){ c.fillStyle=fill; c.fill(p); }
    c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p);
  };
  const ring=(r,color,w)=>{
    const p=new Path2D();
    p.arc(0,0,r,0,tau);
    paint(p,color,w);
  };
  const repeat=(n,draw)=>{
    c.save();
    for(let j=0;j<n;j++){draw(j);c.rotate(tau/n);}
    c.restore();
  };
  const haze=c.createRadialGradient(0,0,0,0,0,507);
  for(const [r,color] of [[0,'#fff9cd22'],[.35,'#bc7aff5e'],[.67,'#602bc68a'],[.84,'#59209ccc'],[.9,'#a568ff80'],[1,'#8832ff00']])haze.addColorStop(r,color);
  c.fillStyle=haze;
  c.fillRect(-512,-512,1024,1024);
  ring(402,'#23114ac4',58);
  ring(155,'#2810529c',26);
  c.shadowBlur=15; c.shadowColor='#ff9935';
  for(const r of [155,313,374,432,450])ring(r,gold,7);
  c.shadowBlur=0;
  for(const r of [139,169,306,375,430,450])ring(r,ivory,3);
  for(const r of [185,350,386,418,463])ring(r,lilac,2.5);
  repeat(128,j=>{
    const length=j%4===0?21:9;
    c.fillStyle=j%4===0?gold:ivory;
    c.fillRect(-2,-402-length/2,4,length);
  });
  // Two interwoven squares surround the open centre.
  c.save();
  for(let j=0;j<2;j++){
    c.rotate(Math.PI/4);
    const frame=new Path2D('M0 -371 L371 0 L0 371 L-371 0 Z');
    paint(frame,ink,10);paint(frame,gold,6);paint(frame,ivory,2);
  }
  c.restore();
  const lancet=new Path2D('M0 -356 C-12 -303 -106 -259 0 -159 C106 -259 12 -303 0 -356Z');
  const leaf=new Path2D('M0 -327 Q-56 -233 0 -188 Q56 -233 0 -327Z');
  const tip=new Path2D('M0 -498 L12 -451 L35 -431 L13 -432 L0 -398 L-13 -432 L-35 -431 L-12 -451Z');
  const gem=new Path2D('M0 -438 L22 -402 L0 -366 L-22 -402Z');
  const fire=new Path2D('M0 -312 L9 -266 L24 -252 L8 -241 L0 -209 L-8 -241 L-24 -252 L-9 -266Z');
  const curl=new Path2D('M0 -357 C25 -300 102 -324 89 -272 C78 -240 41 -271 69 -281');
  const glass=c.createLinearGradient(0,-340,0,-180);
  glass.addColorStop(0,'#fbf0ff');glass.addColorStop(.4,'#c782ff');glass.addColorStop(1,'#482195');
  repeat(8,()=>{
    paint(lancet,gold,6,'#3e1677e0');paint(leaf,lilac,3,glass);
    paint(fire,ivory,2,ivory);
    for(const side of [-1,1]){
      c.save(); c.scale(side,1); paint(curl,ivory,4); c.restore();
    }
    paint(tip,ivory,3,gold);
    paint(gem,gold,5,ink);
    paint(new Path2D('M0 -426 L13 -402 L0 -378 L-13 -402Z'),lilac,2,'#c577ff');
    c.save(); c.rotate(tau/16);
    paint(new Path2D('M-26 -402 Q0 -350 26 -402 Q0 -376 -26 -402Z'),ivory,3,gold);
    paint(new Path2D('M0 -460 L8 -441 L0 -412 L-8 -441Z'),ivory,3,gold);
    paint(new Path2D('M0 -265 L13 -223 L0 -175 L-13 -223Z'),lilac,3,'#c68effaa');
    c.restore();
  });
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export class MiracleCircle {
  constructor(scene) {
    const mat=new THREE.MeshBasicMaterial({
      map:typeof document==='undefined'?null:stainedGlass(),
      ...SCREEN,toneMapped:false,
    });
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(9,9).rotateX(-Math.PI/2),mat);
    this.mesh.name='yueli-miracle';
    this.mesh.visible=false;
    this.mesh.renderOrder=1;
    scene.add(this.mesh);
  }
  begin(cast) {
    this.cast=cast;
    this.duration=cast.t;
    this.age=0;
  }
  release(cast) {
    if(this.cast!==cast)return;
    this.mesh.position.set(cast.hero.x,.115,cast.hero.z);
    this.cast=null;
    this.age=0;
    this.mesh.visible=true;
  }
  update(dt,current,still) {
    const m=this.mesh;
    if(this.cast){
      if(this.cast!==current){this.clear();return;}
      const h=current.hero, t=1-Math.max(0,current.t/this.duration);
      m.position.set(h.x,.115,h.z);
      m.visible=true;
      m.scale.setScalar(still?1:1-.56*(1-t)**3);
      m.rotation.y=still?0:-.52*(1-t)**2;
      m.material.opacity=.82*Math.min(1,t*4);
    }else if(m.visible){
      this.age+=dt;
      if(this.age>=1.65){this.clear();return;}
      const t=this.age;
      m.rotation.y=still?0:t*.14;
      m.scale.setScalar(still?1:1+.05*Math.sin(Math.min(1,t/.5)*Math.PI));
      m.material.opacity=Math.min(1,(1.65-t)/.62);
    }
  }
  clear() {
    this.cast=null;
    this.mesh.visible=false;
  }
}
