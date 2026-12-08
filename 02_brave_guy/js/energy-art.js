// Two independently painted plates. A translucent pigment keeps the silhouette on
// light ground; only the filaments and embers brighten the underlying scene.
import * as THREE from '../vendor/three/three.module.min.js';

const screenBlend={
 blending:THREE.CustomBlending,premultipliedAlpha:true,blendEquation:THREE.AddEquation,
 blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,
 blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
};
export function screenSpriteMaterial(options={}){
 const mat=new THREE.SpriteMaterial({...screenBlend,transparent:true,depthWrite:false,toneMapped:false,...options});
 // The bundled Three.js sprite shader omits the premultiplied-alpha chunk.
 // Multiply after colour encoding so a faint texel cannot screen at full power.
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n gl_FragColor.rgb *= gl_FragColor.a;');
 };
 return mat;
}
const palettes={
 flame:['#963440','#ed5423','#ffdc79'],fan:['#418e88','#81b9a9','#fff8d1'],
 echo:['#588693','#a5d9e9','#edffff'],roar:['#b66d36','#ffbb6e','#fff0c6'],
 halo:['#b87973','#f9d2a1','#fff6df'],eclipse:['#644990','#c298e1','#f2e3ff'],
 rift:['#7046af','#d798ff','#fdecff'],comet:['#599744','#e3e864','#ffffd3'],
};
export const hasEnergy=motif=>Object.hasOwn(palettes,motif);
const sheets=new Map(), count=12, cell=128, pi=Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
function ribbon(c,path,from,to,width,gradient){
 if(to<=from+.008)return;
 const left=[],right=[];
 for(let i=0;i<=32;i++){
  const u=i/32,s=from+(to-from)*u,[x,y]=path(s),[xx,yy]=path(s+.001);
  const w=width*Math.sin(pi*u)**.72*(.64+.36*u)/Math.max(.001,Math.hypot(xx-x,yy-y));
  left.push([x-(yy-y)*w,y+(xx-x)*w]);right.push([x+(yy-y)*w,y-(xx-x)*w]);
 }
 c.beginPath();c.moveTo(...left[0]);for(const p of left)c.lineTo(...p);
 for(let i=right.length-1;i>=0;i--)c.lineTo(...right[i]);
 c.closePath();c.fillStyle=gradient;c.fill();
}
function pathFor(motif,i,t){
 if(motif==='echo'||motif==='roar')return s=>{
  const a=(s-.5)*(motif==='roar'?2.34:2.06),r=7+i*7+10*t;
  return [19+i*9+t*14+r*Math.cos(a),50+1.09*r*Math.sin(a)];
 };
 if(motif==='halo'||motif==='eclipse')return s=>{
  const a=s*(i===1?4.55:2.76)+i*1.65+t*.94,r=12+i*5+t*4;
  return [39+r*Math.cos(a),49+r*.69*Math.sin(a)-.21*r*Math.cos(a)];
 };
 if(motif==='fan')return s=>{
  const a=-1.74+s*(2.65-i*.13)+.18*t,r=29+i*4+8*t;
  return [24+r*Math.cos(a)+s*17,50+r*.69*Math.sin(a)+i*1.5];
 };
 if(motif==='flame')return s=>[
  17+s*(67+i*1.7),50-5*s+(i-1)*11*s+
   (4+7*s)*Math.sin(s*(7.8+i*.7)-t*6+i*.97)*Math.max(0,Math.sin(pi*s))**.8
 ];
 if(motif==='rift')return s=>{
  const bevel=Math.abs(Math.sin(5.8*s+i*.31-.4*t));
  return [17+70*s,51+(i-1)*(4+18*s)+s*10*Math.sin(6*s+i-t*3)-7*bevel];
 };
 return s=>[14+72*s,48+(i-1)*(12-7*s)+10*Math.sin(pi*(s+t*.42)+i*.7)*(1-s)];
}
function paint(c,motif,color,t,light){
 const [shadow,body,hot]=palettes[motif];
 const head=clamp(.18+1.72*t),tail=clamp((t-.38)*1.25);
 const g=c.createLinearGradient(15,56,87,43);
 g.addColorStop(0,light?color:shadow);g.addColorStop(.56,light?hot:body);g.addColorStop(1,light?'#fff7d9':(motif==='flame'?'#e86b34':color));
 for(let i=0;i<3;i++){
  const path=pathFor(motif,i,t),from=clamp(tail+i*.065),to=clamp(head-i*.105);
  const w=(motif==='flame'?6.9:motif==='fan'?3.25:3.65)*(i===1?1:.48);
  if(light){
   c.globalAlpha=.15;ribbon(c,path,from,to,w*2.5,g);
   c.globalAlpha=.82;ribbon(c,path,from+.10,to,w*.34,g);
  }else{
   c.globalAlpha=i===1?.96:.81;ribbon(c,path,from,to,w,g);
  }
 }
 if(!light)return;
 // Fixed tracks carry sparks out of the gesture without flickering between frames.
 for(let i=0;i<7;i++){
  const u=(t-.14-(i%3)*.068)*1.48;if(u<=0||u>=1)continue;
  const sign=i%2?1:-1, x=34+(12+i*5)*u+i*3, y=48+sign*(4+u*(6+i*2))-7*u*u;
  c.globalAlpha=.8*Math.sin(pi*u);c.fillStyle=i%2?hot:color;
  c.beginPath();c.ellipse(x,y,1.2+i%3,.6+i%2*.17,sign*.57,0,pi*2);c.fill();
 }
 c.globalAlpha=1;
}
function plates(motif,color){
 const key=motif+color;if(sheets.has(key))return sheets.get(key);
 const layers=[false,true].map(light=>{
  const cv=document.createElement('canvas');cv.width=cell*4;cv.height=cell*3;
  const c=cv.getContext('2d');
  for(let i=0;i<count;i++){
   c.save();c.translate(cell*(i%4),cell*Math.floor(i/4));c.scale(cell/100,cell/100);
   c.beginPath();c.rect(1,1,98,98);c.clip();paint(c,motif,color,i/(count-1),light);c.restore();
  }
  const base=new THREE.CanvasTexture(cv);base.colorSpace=THREE.SRGBColorSpace;base.generateMipmaps=false;base.minFilter=THREE.LinearFilter;
  const tiles=Array.from({length:count},(_,i)=>{const m=base.clone();m.repeat.set(.25,1/3);m.offset.set(i%4/4,(2-Math.floor(i/4))/3);return m;});
  base.dispose();return tiles;
 });
 sheets.set(key,layers);return layers;
}
export function showEnergy(sprite,motif,color,t,opacity,calm=false){
 const layers=plates(motif,color),i=calm?5:Math.min(count-1,Math.floor(clamp(t)*count));
 let light=sprite.userData.filaments;
 if(!light){
  const mat=screenSpriteMaterial();
  light=new THREE.Sprite(mat);light.name='Screen filaments';light.center.copy(sprite.center);
  light.onBeforeRender=()=>{mat.rotation=sprite.material.rotation;};
  sprite.add(light);sprite.userData.filaments=light;
 }
 sprite.material.map=layers[0][i];sprite.material.opacity=opacity;
 light.visible=true;light.material.map=layers[1][i];light.material.opacity=opacity;
}
// UV.y follows the real projectile velocity; its hot head is at the hit centre.
// Two shared strips let adjacent shots overlap as a plume while sweeping apart.
const jetPlane=new THREE.PlaneGeometry(1,1);
jetPlane.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.05,-.5),.75);
const jetVertex=`
 varying vec2 tex;
 void main(){
  tex=uv;
  vec3 local=vec3(position.x,0.10*(1.-uv.y),uv.y-1.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
 }`;
function jetMaterial(light,phase){
 return new THREE.ShaderMaterial({
  ...(light?screenBlend:{}),transparent:true,depthWrite:false,toneMapped:false,
  side:THREE.DoubleSide,forceSinglePass:true,uniforms:{phase},
  vertexShader:jetVertex,fragmentShader:`
   varying vec2 tex;uniform float phase;
   void main(){
    float u=tex.y,x=(tex.x-.5)*2.,tail=1.-u;
    float bend=tail*(.38*sin(8.*u-4.*phase)+.14*sin(15.*u+phase));
    float width=.085+.30*pow(sin(3.14159*u),.87);
    float a1=abs(x-bend)/width;
    float tongue=bend+tail*(.38+.18*sin(9.*u-3.*phase));
    float a2=abs(x-tongue)/(.045+.09*tail);
    float taper=smoothstep(.015,.34,u)*(1.-smoothstep(.86,1.,u));
    float holes=smoothstep(-.55,.55,sin(14.*u-4.*phase+2.6*x));
    float body=exp(-a1*a1*2.5),edge=exp(-a2*a2*1.8)*holes;
    float heat=exp(-8.*a1*a1)*smoothstep(.32,.83,u);
    vec3 rgb;float alpha;
    ${light?`rgb=mix(vec3(1.,.35,.075),vec3(1.,.97,.64),heat);
      alpha=(.63*heat+.23*edge)*taper;`:
    `rgb=mix(vec3(.38,.045,.016),vec3(1.,.32,.034),body);
      rgb=mix(rgb,vec3(1.,.68,.15),heat);
      alpha=max(body*.82,edge*.66)*taper;`}
    if(alpha<.008)discard;
    gl_FragColor=vec4(rgb,alpha);
    #include <colorspace_fragment>
    ${light?'gl_FragColor.rgb*=gl_FragColor.a;':''}
   }`,
 });
}
export function breathShot(radius,yaw,seed){
 const shot=new THREE.Group(),phase={value:seed*.71};
 shot.name='Dragon breath';shot.rotation.y=yaw;
 shot.scale.set(radius*2.1,1,radius*6.8);
 for(const light of [false,true]){
  const mesh=new THREE.Mesh(jetPlane,jetMaterial(light,phase));
  if(light)mesh.name='Screen filaments';shot.add(mesh);
 }
 shot.userData.flow=phase;return shot;
}
export function advanceBreath(shot,dt,calm=false){if(!calm)shot.userData.flow.value+=dt*2.8;}
export function disposeBreath(shot){for(const child of shot.children)child.material.dispose();shot.removeFromParent();}
export function disposeEnergy(sprite){sprite.userData.filaments?.material.dispose();}
