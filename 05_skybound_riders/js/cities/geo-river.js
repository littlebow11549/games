// Zhongxiao's low-level crossing. The channel and the two water margins come
// from the same ground query as physics. The furnishings are illustrative.
import {LOD,Group} from '../../vendor/three/three.module.js';
import {clipBanks} from './corridors.js?v=r55-flight';
import {architecture} from './architecture.js?v=r54-world';
import {hash} from './profiles.js?v=r54-world';
const steel=0x354451,stone=0xa19788,light=0xffce81;

export function riverDetails(ctx){
  const bridge=ctx.routes[0];
  if(!bridge)return;
  const {x,z,angle,width,length}=bridge;
  const c=Math.cos(angle),s=Math.sin(angle),edge=width/2;
  const p=(u,v,h)=>[x+c*u+s*v,h,z-s*u+c*v];
  const a=architecture(ctx,'Zhongxiao · abutments and guardrails');
  const slab=(u,v,h,w,t,d,color,e=0)=>a.box(...p(u,v,h),w,t,d,color,e,angle);
  const gaps=Math.round(length/96);
  for(let i=1;i<gaps;i++){
    const u=length*(i/gaps-.5);
    if(Math.abs(u)<42)continue; // The navigation opening has no centre pier.
    // Low wet concrete, tide stain, and bearings at the ends of the cap.
    slab(u,0,.49,7.22,1.26,10.22,0x283937);
    slab(u,0,1.22,7.16,.26,10.16,0x625b52);
    slab(u,0,3.35,7.09,3.98,10.09,0x596062);
    for(const sign of [-1,1]){
      slab(u,sign*10,20.25,6,1.36,3.7,steel);
      slab(u,sign*5.07,9.8,1.18,12.8,.21,0x85867e);
      // Angled haunches hug the existing pier heads, outside the clear span.
      for(const side of [-1,1]){
        const q=(v,h)=>p(u+side*3.55,sign*v,h);
        const lo=q(5,13.7),hi=q(11.8,17.17);
        if(side===sign)a.tri(hi,lo,q(5,17.17),0x67717c);
        else a.tri(lo,hi,q(5,17.17),0x67717c);
        a.beam(q(5,13.7),q(11.8,17.17),.17,stone);
      }
      slab(u,sign*5.26,8.1,.82,2.68,.21,0x222d35);
      for(const y of [7.3,8.1,8.9])slab(u,sign*5.39,y,.79,.31,.08,0xffb134,.48);
    }
  }
  for(const sign of [-1,1]){
    const v=sign*(edge+.78);
    slab(0,v,21.04,length,.34,.44,steel);
    slab(0,v,22.29,length,.68,.23,0x777872);
    slab(0,v,24.49,length,.16,.19,0xcac8bc);
    const count=Math.floor(length/6);
    for(let j=0;j<count;j++){
      const u=length*((j+.5)/count-.5);
      // Ends disappear into the two rail strips.
      a.beam(p(u,v,21.61),p(u,v,24.53),.16,0x737d85,0,4);
      if(j%6!==1)continue;
      // Slim curved-arm street lamps sit over the outside traffic lanes.
      const at=(d,h)=>p(u,v-sign*d,h);
      a.beam(at(.48,23.6),at(.48,29.4),.165,steel,0,5,.086);
      a.beam(at(.48,29.4),at(1.3,30.18),.091,steel);
      a.beam(at(1.3,30.18),at(4.4,30.55),.083,steel);
      slab(u,v-sign*4.4,30.46,.56,.19,1.57,light,3.6);
      a.light(...at(4.4,30.31),2.6,light);
    }
    for(const u of [-38,38]){
      const color=u<0?0xf9492b:0x40e9ae;
      slab(u,v*1.03,21.82,2.55,1.41,.36,0x203141);
      slab(u,v*1.046,21.82,1.83,.85,.19,color,4);
      a.light(...p(u,v*1.065,21.82),4.3,color);
    }
  }
  // Flush utility runs, cross bracing and splice plates make the bridge
  // legible on the skim route without reducing the navigation clearance.
  for(const side of [-1,1]){
    const v=(edge+1.05)*side;
    slab(0,v,21.86,length,.23,.12,0x8d9b9e,.11);
    slab(0,side*3.7,19.93,length,.29,.34,0x8b582d,.17);
    slab(0,side*3.15,19.89,length,.22,.21,0x84898d,.23);
    for(let j=-10;j<=10;j++){
      const u=j*13.94;
      slab(u,v,21.91,.57,1.62,.094,0x455460);
      slab(u,v+side*.064,21.98,.094,1.48,.092,0x9ea7a4,.23);
      slab(u,side*3.43,19.72,.21,.16,1.54,steel);
      const slope=j%2?1:-1;
      a.beam(p(u,side*4.8,19.69),p(u+slope*6.9,side*13.1,19.69),.137,0x8a989d,.14,4);
    }
  }
  // Paired channel markers run parallel to the approach under the centre
  // span. Lantern tips remain below the 2.55 m water-skimming floor.
  for(const v of [147,68,-81,-205]){
    const axis=-28-.142*v;
    for(const sign of [-1,1]){
      const u=axis+sign*(v>0?24:29);
      const marker=(h,r,t,col,mode=0,r2=r)=>a.ring(...p(u,v,h),r,t,col,mode,6,r2,r===r2);
      const paint=sign<0?0xd74522:0x108b6f,signal=sign<0?0xff4827:0x49f9bd;
      marker(.18,1.44,.68,0x232f38,0,1.16);
      marker(.63,1.18,.37,paint,.22,.85);
      marker(.89,.82,.19,0xede2be,.42,.57);
      marker(1.27,.56,.67,paint,.33,.27);
      marker(1.73,.35,.17,0x263339);
      marker(1.94,.22,.28,signal,3.4);
      a.light(...p(u,v,1.98),1.5,signal);
    }
  }
  // Hide the fine details from distant city launches, while keeping the
  // original bridge and its collision present at every distance.
  const detail=new LOD(), near=new Group();
  near.add(a.finish({defines:{TAMSUI_DECK:1}}),banks(ctx,p));
  detail.position.set(x,0,z);
  near.position.set(-x,0,-z);
  detail.addLevel(near,0);
  detail.addLevel(new Group(),ctx.quality==='low'?2600:3400,.08);
  ctx.root.add(detail);
  return clipBanks(near,detail.position,ctx.quality==='low');
}

function banks(ctx,p){
  const a=architecture(ctx,'Tamsui · flood wall and riverside path');
  const {field}=ctx;
  const wet=(u,v)=>{
    const [x,,z]=p(u,v,0);
    return field.heightAt(x,z)<0;
  };
  // Trace the first land on either side of the main channel. Leave openings
  // at abrupt changes of bank, including the inlet across the east bar.
  for(const sign of [-1,1]){
    let prev;
    for(let v=-1392;v<=648;v+=12){
      let u=v>0?-v*.31:0;
      if(!wet(u,v)){prev=null;continue;}
      while(Math.abs(u)<720&&wet(u,v))u+=sign*6;
      if(Math.abs(u)>=720){prev=null;continue;}
      const row=(d,h)=>p(u+sign*d,v,h);
      const j=v/12;
      if(prev && Math.abs(u-prev.u)<21){
        const band=(d,y,d2,h,color,mode=0)=>{
          const pts=[prev.row(d,y),row(d,y),row(d2,h),prev.row(d2,h)];
          if(sign<0)pts.reverse();
          a.quad(...pts,color,mode);
        };
        // A dark waterline, sloping stone revetment, and raised cycle path.
        band(-5,-.38,-4,.38,0x384948);
        band(-4,.38,.2,1.72,j%5===0?0x716e64:0x7e7b71);
        band(.2,1.72,.2,2.01,0xbcae98);
        band(.2,2.01,1.1,2.01,0xc9b8a3);
        band(1.1,2.01,4.9,1.96,0x865748);
        band(4.9,1.96,9.1,.15,0x455439);
        if(j%3===0){
          a.beam(row(.84,2),row(.84,2.49),.106,steel);
          a.beam(row(.84,2.49),row(.84,2.68),.114,light,2.9);
          a.light(...row(.84,2.62),1.49,light);
        }
        const seed=hash(j,sign,41);
        if(seed>.23){
          // Faceted riprap, staggered below the lip of the bank.
          a.ring(...row(-3.91,.33),.84+seed,.8,seed>.55?0x494e4b:0x605e54,0,5,.45+seed);
        }
        for(let i=0;i<(ctx.quality==='low'?1:2);i++){
          const n=hash(j,i,154+sign);
          if(n<.18)continue;
          const t=u+sign*(10+10*n),q=v-i*6;
          const [x,,z]=p(t,q,0),h=field.heightAt(x,z);
          if(h<0||h>4)continue;
          // Waterside shrub clumps stay below minimum flight clearance.
          a.orb(x,h+.42,z,2.1+2.5*n,n>.52?0x425831:0x263f35,.07,5,.92+seed*.72);
        }
      }
      prev={u,row};
    }
  }
  return a.finish();
}
