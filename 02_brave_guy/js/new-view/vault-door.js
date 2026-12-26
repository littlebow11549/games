// Round vault door for 3-6, built from the AR-071 P01 sheet: 5.8 x 5.8 x 0.7 m, base centre at the origin, front +Z.
// Real bevels carry the form; vertex colours add the painted light. Two materials, no paid model.
import * as T from '../../vendor/three/three.module.min.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';

const PI=Math.PI,TAU=PI*2,MID=2.9;
const GOLD='#ffffff',DEEP='#8a7a62',EMERALD='#ffffff',FRAME='#5f7f78',INK='#1b2b2b';

export function buildVaultDoor({brass,steel}){
  const parts={gold:[],green:[]};
  // Bevels catch a bright line above and left, a dark one below and right.
  const edge=(x,y,z)=>z>.25&&z<.96?(y*.8-x*.4>0?.42:-.10):0;
  // `glow` lifts faces that look up and darkens those that look down, as the painted sheet does.
  const put=(kind,g,color,{z=0,x=0,y=0,turn=0,glow=.34,uv=2.2}={})=>{
    g=g.index?g.toNonIndexed():g;if(turn)g.rotateZ(turn);g.translate(x,y,z);
    const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color),col=new Float32Array(p.count*3),map=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      const k=1+glow*n.getY(i)*.9-glow*.35*n.getX(i)*.5+edge(n.getX(i),n.getY(i),n.getZ(i))*(kind==='gold'?1:.6);
      col.set([c.r*k,c.g*k,c.b*k],i*3);map.set([(p.getX(i)+n.getX(i)*p.getZ(i))/uv,(p.getY(i)+n.getY(i)*p.getZ(i))/uv],i*2);
    }
    const o=new T.BufferGeometry();o.setAttribute('position',p);o.setAttribute('normal',n);o.setAttribute('color',new T.BufferAttribute(col,3));o.setAttribute('uv',new T.BufferAttribute(map,2));parts[kind].push(o);
  };
  const rounded=(w,h,r,path=new T.Shape())=>{const a=w/2,b=h/2;path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.absarc(a-r,-b+r,r,-PI/2,0);path.lineTo(a,b-r);path.absarc(a-r,b-r,r,0,PI/2);path.lineTo(-a+r,b);path.absarc(-a+r,b-r,r,PI/2,PI);path.lineTo(-a,-b+r);path.absarc(-a+r,-b+r,r,PI,PI*1.5);return path;};
  const plate=(shape,depth,bevel=.03,seg=4)=>new T.ExtrudeGeometry(shape,{depth:Math.max(.001,depth-bevel*2),bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:1,curveSegments:seg}).translate(0,0,bevel);
  // A turned ring or disc: [radius, height], listed from the centre out.
  const turned=(profile,seg=48)=>{const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)).reverse(),seg);return g.rotateX(PI/2);};
  const rivet=(x,y,z,r=.075)=>{put('gold',turned([[0,.09],[r*.66,.07],[r*1.15,0]],8),GOLD,{x,y,z,glow:.55});};
  const at=(r,a)=>[Math.cos(a)*r,MID+Math.sin(a)*r];

  // ---- square mounting plate, raised frame, corner guards
  put('green',plate(rounded(5.7,5.7,.30),.20,.04),INK,{y:MID});
  const rim=rounded(5.7,5.7,.30);rim.holes.push(rounded(4.98,4.98,.16,new T.Path()));put('green',plate(rim,.16,.04),FRAME,{y:MID,z:.18});
  for(const s of[-1,1])for(const d of[-1.18,0,1.18]){rivet(d,MID+s*2.67,.33);rivet(s*2.67,MID+d*1.35,.33);}
  for(const sx of[-1,1])for(const sy of[-1,1]){
    const g=new T.Shape();g.moveTo(-.02,.72);g.lineTo(-.02,.26);g.absarc(.26,.26,.28,PI,PI*1.5);g.lineTo(.72,-.02);g.lineTo(.72,.40);g.lineTo(.56,.40);g.absarc(.56,.56,.16,PI*1.5,PI,true);g.lineTo(.40,.72);g.closePath();
    const turn=sx<0?(sy<0?0:-PI/2):(sy<0?PI/2:PI);put('gold',plate(g,.44,.05,5),GOLD,{x:sx*2.88,y:MID+sy*2.88,turn});
    // Panel in the corner: a brass line following the round door.
    const outline=(o,path)=>{const a0=2.38-o,r=2.62+o,s=Math.sqrt(r*r-a0*a0),lo=s,ang=Math.atan2(lo,a0);path.moveTo(a0,lo);path.absarc(0,0,r,ang,PI/2-ang);path.lineTo(lo,a0);path.lineTo(a0-.24+o*.4,a0);path.lineTo(a0,a0-.24+o*.4);path.closePath();return path;};
    const q=sx<0?(sy<0?PI:PI/2):(sy<0?-PI/2:0);
    put('green',plate(outline(.02,new T.Shape()),.04,0,8),EMERALD,{y:MID,z:.19,turn:q});
    const line=outline(0,new T.Shape());line.holes.push(outline(.055,new T.Path()));put('gold',plate(line,.06,0,8),GOLD,{y:MID,z:.19,turn:q});
    rivet(sx*2.10,MID+sy*2.10,.22,.07);
  }

  // ---- the round door
  put('green',turned([[2.36,.30],[2.44,.24],[2.46,0]]),INK,{y:MID,z:.16});
  put('gold',turned([[1.86,.20],[1.90,.30],[1.97,.335],[2.24,.335],[2.32,.29],[2.36,.18]]),GOLD,{y:MID,z:.14});
  put('gold',turned([[1.955,.337],[1.975,.337]],48),DEEP,{y:MID,z:.142});put('gold',turned([[2.235,.337],[2.255,.337]],48),DEEP,{y:MID,z:.142});
  put('green',turned([[0,.04],[1.20,.04],[1.60,.03],[1.80,0],[1.88,0]]),EMERALD,{y:MID,z:.31,glow:.2});
  put('green',turned([[1.80,.012],[1.88,.10]]),INK,{y:MID,z:.31});
  put('gold',turned([[1.70,0],[1.71,.03],[1.75,.03],[1.76,0]]),GOLD,{y:MID,z:.325});
  for(let i=0;i<8;i++){const a=i*PI/4,[x,y]=at(1.47,a);put('gold',new T.BoxGeometry(.52,.045,.05),GOLD,{x,y,z:.345,turn:a});}
  for(let i=0;i<12;i++){if(i%6===0)continue;const [x,y]=at(2.105,i*PI/6);rivet(x,y,.47,.092);}

  // ---- hand wheel: well, ring, six spokes with grips, hub with the coin badge
  put('green',turned([[0,.02],[1.26,.02],[1.31,0]]),INK,{y:MID,z:.345});
  put('gold',turned([[.95,.02],[.97,.10],[1.02,.135],[1.17,.135],[1.22,.10],[1.24,.02]]),GOLD,{y:MID,z:.36});
  for(let i=0;i<6;i++){
    const a=i*PI/3+PI/2,rod=new T.CylinderGeometry(.075,.085,.62,8).rotateZ(-PI/2),[x,y]=at(.88,a);put('gold',rod,GOLD,{x,y,z:.52,turn:a});
    for(const [r,w,l] of[[.72,.115,.10],[1.06,.115,.10]]){const [u,v]=at(r,a);put('gold',new T.CylinderGeometry(w,w,l,8).rotateZ(-PI/2),r<1?DEEP:GOLD,{x:u,y:v,z:.52,turn:a});}
    const [u,v]=at(1.19,a);put('gold',new T.SphereGeometry(.125,8,6),GOLD,{x:u,y:v,z:.54,glow:.5});
  }
  put('gold',turned([[.47,.22],[.50,.27],[.55,.29],[.61,.27],[.66,.20],[.68,0]],36),GOLD,{y:MID,z:.36});
  put('green',turned([[0,.02],[.49,0]],36),INK,{y:MID,z:.585});
  const coin=(x,y,w=.24)=>{put('gold',plate(rounded(w,.062,.03),.05,.012,2),GOLD,{x,y:MID+y,z:.595,glow:.7});};
  for(let k=0;k<4;k++)coin(.055,-.115+k*.072);coin(-.13,-.115,.18);coin(-.13,-.043,.18);
  for(const s of[-1,1])for(let k=0;k<5;k++){const a=-PI/2+s*(.42+k*.42),leaf=new T.SphereGeometry(1,5,4).scale(.075,.032,.03);const [x,y]=at(.375,a);put('gold',leaf,GOLD,{x,y,z:.61,turn:a+s*(PI/2-.5),glow:.6});}

  // ---- hinge on the left, latch on the right
  const post=(y,h,r,kind,color)=>put(kind,new T.CylinderGeometry(r,r,h,12),color,{x:-2.16,y:MID+y,z:.46});
  put('green',plate(rounded(.62,3.0,.08),.12,.03),INK,{x:-2.16,y:MID,z:.26});
  post(0,2.86,.15,'gold',DEEP);
  for(const s of[-1,1]){post(s*.80,.56,.205,'green',EMERALD);post(s*1.21,.26,.225,'gold',GOLD);post(s*1.40,.10,.17,'gold',GOLD);post(s*.42,.20,.225,'gold',GOLD);
    put('green',plate(rounded(.80,.84,.08),.06,0),INK,{x:-1.66,y:MID+s*.80,z:.44});put('gold',plate(rounded(.72,.74,.07),.13,.04),GOLD,{x:-1.66,y:MID+s*.80,z:.46});
    for(const d of[-.18,.18])rivet(-1.52,MID+s*.80+d,.59,.075);}
  put('green',plate(rounded(1.02,.86,.08),.08,0),INK,{x:1.96,y:MID,z:.42});put('gold',plate(rounded(.80,.74,.07),.15,.045),GOLD,{x:1.86,y:MID,z:.46});
  put('gold',plate(rounded(.26,.96,.06),.34,.05),GOLD,{x:2.36,y:MID,z:.30});put('gold',plate(rounded(.07,.62,.02),.03,.01),DEEP,{x:1.62,y:MID,z:.60});
  for(const d of[-.18,.18])rivet(1.98,MID+d,.61,.08);

  brass=calm(brass.image);
  const scene=new T.Group();scene.name='Vault door';
  const make=(kind,map)=>{map.needsUpdate=true;const m=new T.MeshStandardMaterial({name:kind==='gold'?'vault brass':'vault steel',map,vertexColors:true,roughness:.72,metalness:0});scene.add(new T.Mesh(mergeGeometries(parts[kind]),m));for(const g of parts[kind])g.dispose();return m;};
  return {scene,gold:make('gold',brass),green:make('green',steel)};
}

// The delivered brass, quieter: at door size its full contrast reads as wood grain.
function calm(image){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#d9a03c';g.fillRect(0,0,256,256);g.globalAlpha=.34;g.drawImage(image,0,0,256,256);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
