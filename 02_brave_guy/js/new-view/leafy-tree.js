// Green trees beside the route of 1-1 and 1-2: many small sprigs over a dark core, each lit by the clump it sits on, not by its
// own angle. They cost about three of the old card trees, so only the nearest few use them.
// Cherries stay as they were: tried the same way they looked no better by day and muddier at dusk. ?tree=old brings the old ones back.
import * as T from '../../vendor/three/three.module.min.js';
import {rng,trunk} from './stage-kit.js?v=20261226duo';
import {propMaterial} from './campus-material.js?v=20261229view2';
export const NEAR_TREES=new URLSearchParams(location.search).get('tree')!=='old';

// Clumps: x, y, z, radius, height squash. Big masses first; the small ones break the outline.
const CLUMPS=[[0,6.45,0,1.95,.80],[2.35,5.35,.75,1.45,.72],[-2.35,5.2,-.5,1.5,.72],[.45,5.15,-2.2,1.4,.72],[-.6,4.95,2.3,1.42,.72],[.65,8.0,.25,1.35,.78],[-1.35,7.45,.85,1.2,.74],
  [3.15,4.2,-.7,.92,.70],[-3.05,4.0,1.0,.95,.70],[1.55,4.05,2.3,.92,.70],[-1.35,4.0,-2.35,.92,.70],[2.05,6.95,-.9,1.02,.74],[-1.9,6.35,-1.35,.95,.74]];
const LIMBS=[[[0,-.2,0,.56],[.03,.35,0,.40],[-.05,1.2,.04,.31],[.08,2.4,0,.27],[0,3.9,.05,.20],[.05,6.0,.05,.09]],[[.02,1.9,0,.21],[.75,3.0,.2,.15],[1.7,4.3,.45,.10],[2.0,5.2,.5,.05]],[[.05,2.2,0,.20],[-.75,3.2,-.1,.14],[-1.7,4.3,-.35,.09],[-2.0,5.1,-.4,.05]],[[.05,2.5,0,.17],[.15,3.5,-.8,.12],[.3,4.7,-1.7,.06]],[[.03,2.3,0,.16],[-.15,3.4,.85,.11],[-.4,4.6,1.7,.06]],[[1.0,3.4,.3,.09],[2.0,3.9,-.2,.06],[2.7,4.3,-.5,.03]],[[-1.0,3.5,-.1,.09],[-2.0,3.8,.4,.06],[-2.6,4.1,.7,.03]]];

/** Takes the trees nearest the walkable edge out of `list`, up to `count` within `reach`. */
export function takeNear(list,distance,count,reach){
  const near=list.map((t,i)=>[distance(t[0],t[1]),i]).filter(e=>e[0]<reach).sort((a,b)=>a[0]-b[0]).slice(0,Math.max(0,count)).map(e=>e[1]).sort((a,b)=>b-a);
  return near.map(i=>list.splice(i,1)[0]);
}

/** Four painted sprigs in a 2 x 2 sheet; the centre of the sheet is a plain patch for the core. */
export function sprigTexture(){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=rng(53),H=S/2;
  // Close in value on purpose: strong light and dark inside a sprig would drown the light on the clump.
  const tones=[['#57862d','#6b9d36'],['#669834','#7fb13f'],['#77aa3c','#95c54b'],['#8abc46','#add65c']];
  const leaf=(x,y,a,l,w,[dark,light])=>{g.save();g.translate(x,y);g.rotate(a);
    g.fillStyle=dark;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.42,0,-l);g.quadraticCurveTo(-w,-l*.42,0,0);g.fill();
    g.fillStyle=light;g.beginPath();g.moveTo(0,-l*.04);g.quadraticCurveTo(w,-l*.42,0,-l);g.lineTo(0,-l*.04);g.fill();g.restore();};
  for(let k=0;k<4;k++){const cx=(k%2+.5)*H,cy=((k>>1)+.5)*H;
      // Leaves scattered over a lopsided patch and swept one way, so no sprig reads as a flower. Dark ones first, light ones on top.
      const sweep=k*1.7+.4,squash=.72+r()*.2;
      for(const [n,len,wide,from,reach] of[[17,58,23,0,72],[15,52,22,1,66],[9,46,20,2,54]])for(let i=0;i<n;i++){
        const a=i*2.39996+r()*.8,o=reach*Math.sqrt((i+.3)/n),x=Math.cos(a)*o,y=Math.sin(a)*o*squash,cs=Math.cos(sweep),sn=Math.sin(sweep);
        leaf(cx+x*cs-y*sn,cy+x*sn+y*cs,sweep+(r()-.5)*2.5+(o/reach)*Math.sin(a-sweep)*.6,len*(.75+r()*.35),wide*(.8+r()*.35),tones[Math.min(3,from+(r()<.3?1:0))]);}}
  g.fillStyle='#4f7a2a';g.fillRect(H-8,H-8,16,16);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

/** One geometry, one draw: sprigs first, then the core, which is mostly rejected by depth behind them. `count` is the number of sprigs asked for on the whole tree. */
export function leafyTree(count=1000){
  const r=rng(19),pos=[],nor=[],uv=[],corner=[],card=[],idx=[],inner=[],p=new T.Vector3(),n=new T.Vector3(),mid=new T.Vector3(0,5.0,0),out=new T.Vector3();
  const depth=(q,skip)=>{let d=9;CLUMPS.forEach(([x,y,z,R,s],i)=>{if(i!==skip)d=Math.min(d,Math.hypot(q.x-x,(q.y-y)/s,q.z-z)/R);});return d;}; // under 1 is inside another clump
  // The core closes the gaps with shade. Its corners are zero, so the card shader leaves it where it is.
  for(const [x,y,z,R,s] of CLUMPS){const g=new T.IcosahedronGeometry(R*.84,1),a=g.attributes.position;
    for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i);n.copy(p).normalize();inner.push(pos.length/3);pos.push(x+p.x,y+p.y*s,z+p.z);nor.push(n.x,n.y,n.z);uv.push(.5,.5);corner.push(0,0);card.push(0,0,.10+.22*Math.max(0,n.y));}
    g.dispose();}
  const area=CLUMPS.reduce((k,c)=>k+c[3]*c[3],0);let sprigs=0;
  CLUMPS.forEach(([x,y,z,R,s],k)=>{const N=Math.round(count*R*R/area);for(let i=0;i<N;i++){
    const h=1-2*(i+.5)/N,q=Math.sqrt(1-h*h),a=i*2.39996+r()*.35;n.set(q*Math.cos(a),h,q*Math.sin(a));
    const lift=.90+r()*.16+(r()<.12?.12:0);p.set(x+n.x*R*lift,y+n.y*R*s*lift,z+n.z*R*lift);
    const near=depth(p,k);if(near<.93)continue; // buried where clumps meet: nobody sees it, so it is not drawn
    out.copy(p).sub(mid).normalize().lerp(n,.85).normalize();
    // Shade belongs to the clump: bright crown, dark skirt, darker still where it tucks under a neighbour.
    const occ=T.MathUtils.clamp((.10+1.02*T.MathUtils.smoothstep(n.y,-.55,.72))*(.30+.70*T.MathUtils.smoothstep(near,.84,1.20))+(r()-.5)*.08,.05,1);
    const size=(.36+r()*.18)*(1000/count)**.4,roll=r()*6.283,co=Math.cos(roll),si=Math.sin(roll),u=(k+i)%2,v=(i>>1)%2,b=pos.length/3;sprigs++;
    for(const [X,Y] of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(p.x,p.y,p.z);nor.push(out.x,out.y,out.z);corner.push(X*co-Y*si,X*si+Y*co);card.push(size,.10+r()*.02,occ);uv.push((u+.5+X*.455)/2,(v+.5+Y*.455)/2);}
    idx.push(b,b+1,b+2,b,b+2,b+3);}});
  const top=new T.BufferGeometry();for(const [name,a,w] of[['position',pos,3],['normal',nor,3],['uv',uv,2],['corner',corner,2],['card',card,3]])top.setAttribute(name,new T.Float32BufferAttribute(a,w));top.setIndex([...idx,...inner]);
  top.userData.sprigs=sprigs;return {trunk:trunk(LIMBS),top};
}

/** Places the green trees nearest the route with the new crown; the rest stay in `greens` for the old geometry. */
export function dressNear({greens,edge,low,keep,put,bark,tone}){
  const mine=takeNear(greens,edge,low?3:4,14);if(!mine.length)return;
  const tree=leafyTree(low?520:1000);keep(tree.trunk);keep(tree.top);
  put('Near trunks',tree.trunk,bark,mine);put('Near crowns',tree.top,keep(propMaterial(keep(sprigTexture()),{card:true,tone})),mine);
}
