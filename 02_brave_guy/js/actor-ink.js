import * as THREE from '../vendor/three/three.module.min.js';
import {performances,inkBeat} from './actor-performance.js?v=20261208ensemble';

// Short strokes start at the emitting joint. Each set is drawn once and shared
// by the actors of that role, including simultaneous copies of a common enemy.
const sheets=new Map(), cell=96, total=8;
// Closed ink silhouettes keep their colour at the gameplay camera's pixel size.
const shapes={
 flame:'M-25,8 Q-8,10 -17,-7 Q-3,-3 -3,-15 Q8,-8 12,-20 Q31,-11 35,1 Q23,18 -4,13 Q5,9 6,4 Q-9,12 -25,8Z',
 gust:'M-25,15 Q11,20 24,-6 Q25,-14 17,-20 Q36,-14 30,1 Q19,23 -8,22 Q2,20 6,17 Q-7,20 -25,15Z',
 ember:'M-8,6 Q5,4 7,-6 Q13,5 4,9Z',
 rift:'M-26,7 L-6,-6 -9,-1 11,-16 7,-5 34,-11 11,2 16,-5 -6,11 -2,3Z',
 claw:'M-20,11 Q5,3 23,-12 Q15,2 -1,8Z',
 comet:'M-27,8 Q-4,-4 7,-12 Q25,-13 33,0 Q25,13 8,14 Q-9,11 -21,15 L-6,6Z',
 paper:'M-9,-9 Q-1,-5 10,-8 L8,8 Q-2,12 -10,6Z',
 feather:'M-13,10 Q-14,-2 -6,-4 L-5,0 Q-2,-12 14,-15 Q15,-3 6,2 L9,1 Q4,9 -7,8Z'
};
const paths=new Map();
const motionPreference=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function paint(c,style,t){
 const {motif,color}=style;
 const spread=1-(1-t)**2, x=24+24*spread;
 function silhouette(shape,cx,cy,sx=1,sy=sx,angle=0,fill=color){
  c.save();c.translate(cx,cy);c.rotate(angle);c.scale(sx,sy);c.lineJoin='round';
  if(!paths.has(shape))paths.set(shape,new Path2D(shape));
  const path=paths.get(shape);
  c.strokeStyle='#39263c';c.lineWidth=3.8;c.stroke(path);c.fillStyle=fill;c.fill(path);c.restore();
 }
 function stroke(points,width=5){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.lineCap='round';c.lineJoin='round';
  for(const [size,ink] of [[width+3.1,'#39263c'],[width,color],[width*.27,'#fff8d8']]){
   c.lineWidth=size;c.strokeStyle=ink;c.stroke();
  }
 }
 function arc(cx,cy,rx,ry,a,b,width=4){
  const pts=[];for(let i=0;i<=14;i++){const angle=a+(b-a)*i/14;pts.push([cx+rx*Math.cos(angle),cy+ry*Math.sin(angle)]);}
  stroke(pts,width);
 }
 function shard(cx,cy,dx,dy,w){
  const len=Math.max(.01,Math.hypot(dx,dy)),sx=-dy/len*w,sy=dx/len*w;
  const tip=[cx+dx,cy+dy];
  c.beginPath();c.moveTo(cx-dx*.28,cy-dy*.28);c.lineTo(cx+sx,cy+sy);c.lineTo(...tip);c.lineTo(cx-sx,cy-sy);c.closePath();
  c.fillStyle=color;c.fill();c.lineWidth=1.8;c.strokeStyle='#392c40';c.stroke();stroke([[cx,cy],tip],1.4);
 }
 const r=13+18*spread;
 switch(motif){
 case 'fan':
  // A folded fan opens at the wrist; the wind then peels away from it.
  c.save();c.translate(x-13,49);c.rotate(-.64+.84*spread);
  for(let i=0;i<4;i++){
   const a=-1.05+i*.47,b=a+.47;
   c.beginPath();c.moveTo(0,0);c.ellipse(0,0,r*.80,r*.77,0,a,b);c.closePath();
   c.fillStyle=i%2?'#e5a158':'#ffdda5';c.fill();
  }
  arc(0,0,r*.8,r*.77,-1.05,.83,2.8);
  for(const a of [-1.05,-.11,.83])stroke([[0,0],[r*.8*Math.cos(a),r*.77*Math.sin(a)]],1.9);
  c.restore();
  silhouette(shapes.gust,x+3,47,.64+.48*spread,.69+.27*spread,-.88+.42*t,'#ffe5ad');
  shard(x+25,33,7,-9,2.6);
  break;
 case 'echo':case 'roar':case 'signal':
  for(let i=0;i<3;i++){const a=x+i*12, ry=8+i*5+spread*4;
   if(motif==='signal')stroke([[a-4,48],[a,48],[a+2,48-ry],[a+5,50+ry/2],[a+8,48]],2.5);
   else arc(a-6,48,8+i*2,ry,-1.13,1.13,motif==='roar'?5:3);}
  break;
 case 'clock':case 'halo':case 'eclipse':
  arc(x+2,47,r,r*.80,-2.8+t*.5,2.4+t*.6,5);
  if(motif==='clock'){stroke([[x+2,47-r*.58],[x+2,47],[x+12,50]],3);}
  if(motif==='halo'){shard(x+r-1,40,5,-10,3);shard(x-r+3,55,4,7,2);}
  if(motif==='eclipse')arc(x+3,47,r*.72,r*.66,.36,4.7,6);
  break;
 case 'paper':case 'stamp':
  for(let i=0;i<3;i++){const a=x+i*12,b=48+(i-1)*(9+spread*7);
   if(motif==='paper'){
    c.save();c.translate(a,b);c.rotate((i-1)*.38+t*(i%2?-.8:.7));
    silhouette(shapes.paper,0,0,.85+i*.05,.78+.18*Math.cos(i+t*4));
    c.fillStyle='#fff2cd';c.fillRect(-4,-2,9,2);c.restore();}
   else stroke([[a-7,b+3],[a-7,b-4],[a+7,b-4],[a+7,b+3]],4);}
  break;
 case 'quill':case 'feather':
  for(let i=0;i<2;i++){const a=x+i*18,b=53-i*15;if(motif==='feather')silhouette(shapes.feather,a,b,.73+i*.09,.8,-.24+t*.43);
   else shard(a,b,12,-12-i*4,4);
   stroke([[a-8,b+8],[a+7,b-8]],2);stroke([[a-1,b],[a-4,b-6]],2);}
  break;
 case 'coil':case 'smoke':case 'dream':
  for(let i=0;i<2;i++){const pts=[];for(let j=0;j<=16;j++){
   const u=j/16;pts.push([x-14+u*(32+spread*14),51-i*10+Math.sin(u*Math.PI*2+t*2+i)*(motif==='smoke'?7:10)]);}
   stroke(pts,i===0?4:2);}
  if(motif==='dream')shard(x+31,36,5,-6,2.8);
  break;
 case 'crystal':case 'guard':case 'metal':
  for(let i=0;i<3;i++){const a=(i-1)*.68;
   if(motif==='crystal'){shard(x+12*Math.cos(a),48+15*Math.sin(a),14*Math.cos(a),15*Math.sin(a),3.8);}
   else if(motif==='guard'){stroke([[x+i*9-6,36],[x+i*9+2,40],[x+i*9+4,49],[x+i*9,57]],3);}
   else arc(x-5,48,r-i*7,r*.73-i*4,-1.22,1.07,3);}
  break;
 case 'surprise':
  for(let i=0;i<3;i++)shard(x+(i-1)*11,44,(i-1)*6,-13-spread*8,3.7);
  break;
 case 'flame':
  silhouette(shapes.flame,x+5,48,.67+.48*spread,.64+.45*Math.sin(Math.PI*t));
  c.save();c.translate(x+7,49);c.scale(.61+.22*spread,.57);c.fillStyle='#ffe79e';c.fill(paths.get(shapes.flame));c.restore();
  silhouette(shapes.ember,x+15,50,.68,.76,0,'#fff7d1');
  shard(x+28,33,5+5*t,-5,2.7);break;
 case 'rift':
  silhouette(shapes.rift,x,45,.85+spread*.31,1.04);
  stroke([[x-9,59],[x+6,50],[x+2,57],[x+20,47]],2.3);break;
 case 'claw':
  for(let i=-1;i<=1;i++)silhouette(shapes.claw,x+3-i*3,49+i*(8+spread*2),i===0?1.06:.80,.82,-.13+.16*t);
  break;
 case 'comet':
  silhouette(shapes.comet,x+1,48,.78+.25*spread,.78);
  arc(x+13,48,12,10,-1.04,.95,3.4);
  shard(x-11,64,-13,3,2.4);break;
 case 'speed':
  for(let i=-1;i<=1;i++)shard(x-3+i*4,48+i*(6+spread*5),i===0?32:20,i*4,i===0?5:2.6);
  break;
 }
}
// When a move uses a different body part, keep its accent with the actual source.
const moveInk={
 angel_playable:{skill3:['mixamorigLeftHand','halo'],ult:['mixamorigRightHand','crystal']},
 midKing:{skill3:['R_FrontPaw','claw']},ganqiaoFull:{skill2:['R_FrontPaw','claw'],skill3:['L_FrontPaw','roar']},
 guan:{guanPies:['R_Wing','paper']},xinji:{chargeRush:['R_WingTip','speed']},
 hell:{attack1:['L_Hand','flame'],attack3:['L_Hand','flame'],hellQuake:['R_Foot','rift']},
 lan_school:{skill1:['Head','echo']},lan_manager:{officeWhistle:['Head','echo'],officeHeal:['L_Hand','halo']},
 junxiong_office:{hit:['Head','surprise']},incubus:{talk:['Head','echo']},
 incubus_final:{talk:['Head','eclipse'],finalQuake:['R_Foot','rift']},
};
function frames(style){
 const id=style.motif+style.color;
 if(sheets.has(id))return sheets.get(id);
 const canvas=document.createElement('canvas');canvas.width=4*cell;canvas.height=2*cell;
 const ctx=canvas.getContext('2d');
 for(let i=0;i<total;i++){
  const x=i%4*cell,y=Math.floor(i/4)*cell;ctx.save();ctx.translate(x,y);
  ctx.beginPath();ctx.rect(2,2,cell-4,cell-4);ctx.clip();paint(ctx,style,i/(total-1));ctx.restore();
 }
 const sheet=new THREE.CanvasTexture(canvas);sheet.colorSpace=THREE.SRGBColorSpace;sheet.generateMipmaps=false;sheet.minFilter=THREE.LinearFilter;
 const tiles=Array.from({length:total},(_,i)=>{const tile=sheet.clone();
  tile.repeat.set(1/4,1/2);tile.offset.set(i%4/4,1-(Math.floor(i/4)+1)/2);return tile;});
 sheet.dispose();sheets.set(id,tiles);return tiles;
}

const direction=new THREE.Vector3();
export class ActorInk {
 constructor(role,root,model,height){
  this.role=role;this.profile=performances[role];this.root=root;this.height=height;
  this.anchor=model.getObjectByName(this.profile.joint);
  this.other=model.getObjectByName(this.profile.joint.replace('Right','Left').replace(/^R_/,'L_'));
  this.moves={};
  for(const [state,[joint,motif]] of Object.entries(moveInk[role]||{})){
   this.moves[state]={anchor:model.getObjectByName(joint),motif,color:this.profile.color};
  }
 }
 update(state,action,alternate){
  const p=this.profile,beat=inkBeat(p,state),calm=motionPreference?.matches;
  // Keep a quick jab legible for several frames at normal speed. Long casts
  // keep their authored release point, with a shorter anticipation around it.
  const clipSeconds=action.getClip().duration/Math.max(.01,Math.abs(action.getEffectiveTimeScale()));
  const beatLength=state==='idle'?.14:state==='rescue'?.42:Math.min(.66,Math.max(.24,.17/clipSeconds));
  const phase=action.time/action.getClip().duration;
  const age=(phase-Math.max(0,beat-beatLength*.32))/beatLength;
  if(beat===undefined||!this.anchor||age<0||age>=1||phase>=1||(calm&&state==='idle')){
   if(this.sprite)this.sprite.visible=false;return;
  }
  if(!this.sprite){
   const mat=new THREE.SpriteMaterial({depthWrite:false,toneMapped:false,transparent:true});
   this.sprite=new THREE.Sprite(mat);this.sprite.name='Actor ink | '+this.role;
   this.sprite.center.set(.24,.5);this.root.add(this.sprite);
   this.sprite.onBeforeRender=(renderer,scene,camera)=>{
    direction.setFromMatrixColumn(this.root.matrixWorld,2).transformDirection(camera.matrixWorldInverse);
    mat.rotation=Math.atan2(direction.y,direction.x);
   };
  }
  const swapsHand=this.role==='ganqiao'||this.role==='ganqiao_mid'||this.role==='jiasen';
  const sprite=this.sprite,hand=state==='attack1'||(swapsHand&&alternate&&state==='attack');
  const override=this.moves[state],anchor=override?.anchor||(hand&&this.other?this.other:this.anchor);
  const tiles=frames(override||p);
  anchor.getWorldPosition(sprite.position);this.root.worldToLocal(sprite.position);
  sprite.position.y+=this.height*.035;
  // The dragon's jaw pivot is behind the snout. Project the plume past its teeth.
  const breath=this.role==='ganqiaoFull'&&state==='skill1';
  if(breath){
   sprite.position.z+=this.height*(calm?.27:.19+.26*age);
   sprite.position.y=Math.max(this.height*.33,sprite.position.y);
  }
  sprite.visible=true;
  sprite.material.map=tiles[calm?3:Math.min(total-1,Math.floor(age*total))];
  sprite.material.opacity=(state==='idle'?.48:.96)*Math.min(1,.45+age*5,(1-age)*3);
  sprite.scale.setScalar(this.height*p.extent*(breath?2.05:state==='idle'?.65:1.45)*(calm?1:.72+.39*Math.min(1,age/.34)));
 }
 dispose(){if(this.sprite){this.sprite.removeFromParent();this.sprite.material.dispose();}}
}
