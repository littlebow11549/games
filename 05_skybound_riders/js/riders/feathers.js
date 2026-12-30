import {sprintAmount,blendRotation} from './sprint.js?v=r55-flight';
// Feather groups share an articulated shoulder, but fold and twist
// individually along the wrist. Folded quills lie down the back; the spread
// sweeps from leading edge to tips on launch and reverses in a dive.
import { Vector3 } from '../../vendor/three/three.module.js';
import { paint, sides, clamp, smooth } from './rig.js?v=r55-flight';

const { sin,cos,PI }=Math;
const mix=(a,b,t)=>a+(b-a)*t;
// Warm diffusely transmitted light keeps feathers readable in backlight.
const ivory=paint(0xfff9eb,.69,.03,.38);
const pearl=paint(0xfffcef,.63,.01,.31);
const linen=paint(0xfff9ee,.58,.03,.42);
const down=paint(0xf5ede6,.66,.02,.31);
const primaries=paint(0xe0deef,.64,.02,.19);
const highlight=paint(0xfff4cc,.49,.16,.51);
const trim=paint(0xffecc2,.48,.06,.16);

// Sculpted camber, tapered vanes, a split at the tip and a central shaft.
function plume(r,bone,s,i,mat,x0,y0,z0,length,width,curve,center,detail) {
  const n=detail?(r.high?12:r.low?7:9):(r.high?7:r.low?4:6);
  const cols=r.high && detail?6:4;
  function point(u,t) {
    const q=u*2-1, a=PI*t;
    // Retain a broad, soft vane across most of the shaft. The outer
    // flight feathers taper further, the coverts close with a rounded tip.
    const tip = Math.max(0,1-t*t)**(detail ? .62 : .43);
    const vane=.33+.84*sin(PI*(.13+.584*t)**.92);
    // The root disappears beneath the preceding fan. Feather the exposed
    // rim so the folded wing never presents a stack of straight cut edges.
    const root=.24+.76*smooth(clamp(t/.21));
    const bulge=vane*tip*root;
    const split=r.low||t<.5 ? 0 : .073*width*bulge*q*sin(17*t+i*.74);
    const thickness=.247*width*(1-t*t)*root;
    const arch=sin(a)*width*(.32+.08*sin(i*2.7));
    const rake=curve*t*t-.18*curve*sin(a);
    const x=x0+rake+(q*.96-.09)*width*bulge+split;
    const twist=q*t*width*(.127+.13*cos(i*1.8));
    const curl=detail?.054*sin(i*1.72)+.063*sin(i*.81):.017*cos(i);
    const y=y0+arch-(q*q+.18*q)*thickness+twist*bulge-.052*t*t+curl*t*t*t;
    const z=z0+t*length+width*(.09*q*q*(1-root)-.116*Math.abs(q)*sin(a)-.15*q*q*t*bulge);
    // Layered occlusion at the roots and a soft ridge along the shaft
    // survive the mobile mesh even where individual barbs are subpixel.
    const ridge=1-Math.abs(q);
    const value=(.69+.35*t+.051*cos(i*2.17))*(1-.31*q*q+.17*ridge**4);
    return [x*s,y,z,value];
  }
  r.patch(bone,mat,cols,n,point,s>0,2);
  if (!detail || r.low) return;
  const path=[];
  for(let j=0;j<=n;j++) {
    const p=j/n;
    const [x,y,z]=point(.5,p);
    const w=(.0011+.022*width)*(1-p*p);
    path.push([x,y+w*.32,z,w,w*.94]);
  }
  r.stroke(bone,center,path,[1,0,0],r.high?5:4);
  if (!r.high) return;
  for(let j=0;j<3;j++) {
    const t=.42+.102*j;
    for(const side of sides) {
      r.patch(bone,highlight,1,2,(u,v)=>{
        const [x,y,z]=point(.5+side*.427*v,t+.162*v+.004*u);
        return [x,y+.001,z,.97-.19*v];
      },s*side<0);
    }
  }
}

function feathers(r,bone,s,i,p) {
  const outer = p>.69;
  const curl = .011 + .218*p*p;
  const size = .886+.555*p-.095*sin(PI*p)+.096*sin(i*2.47+.8);
  const stagger=.044*cos(i*1.79);
  const width = (.184+.088*p)*(r.low?1.21:1);
  let height= .015*sin(i*2.34);
  // Primary and secondary flight feathers.
  plume(r,bone,s,i,i%3===0?down:primaries,0,height,-.041,size,width,curl,
    i%3===0?highlight:ivory,true);
  height+=.058;
  plume(r,bone,s,i+1,down,.043,height,.006,size*.762+stagger,width*.923,curl*.66,
    outer?trim:highlight,false);
  // Overlapping, shorter coverts.
  height+=.046;
  plume(r,bone,s,i,linen,0,height,-.076,size*.563-stagger,width*.924,curl*.46,
    ivory,false);
  if(!r.low) {
    plume(r,bone,s,i+2,pearl,.078,height+.022,.025,size*.397,width*.613,curl*.31,
      ivory,false);
  }
  plume(r,bone,s,i+3,ivory,-.017,height+.053,-.104,size*.388+stagger,width*.834,
    -.041,highlight,false);
  if (i%2===0 || r.high) {
    plume(r,bone,s,i+4,linen,.032,height+.084,-.12,size*.323,width*.706,
      -.046,trim,false);
  }
}

// A continuous down-filled leading edge. Quills overlap it on both sides,
// including in the closed pose where their roots sit almost edge-to-edge.
function cover(r,bones,s) {
  const count=bones.length;
  function leading(v) {
    const p=v*(count-1);
    const i=Math.min(count-2,Math.floor(p));
    return [bones[i+1],p-i,bones[i]];
  }
  const rows=(count-1)*2;
  r.patch(bones[0],down,8,rows,(u,v)=>{
    const a=u*2*PI, taper=1-.55*v*v;
    return [0,(.046+.123*sin(a))*taper,(.057+.193*cos(a))*taper,
      .74+.12*sin(a)+.086*sin(11*PI*v),...leading(v)];
  },s<0);
  for(let i=0;i<count;i++) {
    const p=i/(count-1);
    plume(r,bones[i],s,i,linen,.009,.169,-.111,.446,.169,
      .122*(1-p*.43),highlight,false);
    // The underside remains visible in the folded pose.
    plume(r,bones[i],s,i,pearl,.028,-.045,-.142+.036*sin(i*3.16+.4),.591+.063*sin(i*2.13),.169,
      .032,linen,false);
    if(!r.low||i%2===0)plume(r,bones[i],s,i,linen,.019,-.064,-.15,
      .364+.066*cos(i*2.5),.146,-.017,linen,false);
  }
}

function wing(r,base,s) {
  const id=s<0?'L.':'R.';
  const root=r.bone(base,id+'Wing');
  const bones=[];
  const n=r.low?8:10;
  for(let i=0;i<n;i++) {
    const bone=r.bone(root,id+'Quill.'+(i+1));
    bones.push(bone);
    feathers(r,bone,s,i,i/(n-1));
  }
  cover(r,bones,s);
  r.socket(bones[n-1],s*.171,-.028,1.346,id+'Wingtip');
  return {s,root,bones};
}

export function wings(r,h) {
  const wings=sides.map(s=>wing(r,r.base,s));
  const pivot=new Vector3();
  return (time,turn,pitch,boost,wind,open,impact,reduced,power,bankLoad,liftLoad,thrust,pulse)=>{
    const wave = reduced ? .14 : 1;
    const dive=clamp(-pitch)*wind;
    const dash=sprintAmount(boost);
    const fold=clamp(1-open+(dive*.51+boost*.18)*(1-power));
    const stroke=sin(time*2.34)*(1-.76*wind)*wave+.056*sin(time*1.89)*wave;
    for(const {s,root,bones} of wings) {
      pivot.set(s*.137,.301,.073)
        .applyQuaternion(h.chest.quaternion).add(h.chest.position)
        .applyQuaternion(h.hips.quaternion).add(h.hips.position);
      root.position.copy(pivot);
      root.rotation.set(.024*open-.078*pitch,
        -s*(.061*wind+.207*dive+.159*boost)-turn*.047,
        s*(.209*stroke+.176*wind+.193*impact)-turn*.146,'ZXY');
      if(dash)blendRotation(root,dash,-.043-.069*pitch,
        -s*(.176+.061*dive)-.064*turn,s*(.347+.063*power+.103*stroke)-.13*turn);
      // Let the tips trail the shoulder on a bank or pull-up. The wing
      // origin remains rigidly mounted even while the outer primaries bow.
      const bend=open*(.207*s*bankLoad-.224*liftLoad-.089*thrust+.297*pulse);
      for(let i=0;i<bones.length;i++) {
        const p=i/(bones.length-1), bone=bones[i];
        const lift=smooth(clamp((open-.23*p)/.77));
        const sweep=mix(1,fold,lift);
        const spread=.139+(1.583+.21*power)*p;
        const bank=turn*s;
        const dip=wave*.032*sin(time*4.38-p*3.4);
        const lag=wave*.061*sin(time*2.34-p*1.97);
        bone.position.set(
          s*mix(spread,.083+.264*p+.054*sin(p*PI),sweep),
          mix(.043+.51*sin(2.84*p)+.216*p*p+.15*stroke*p+(.35*power+bend)*p*p+lag*p,
            .079+.437*sin(2.97*p),sweep)+dip*p,
          mix(.014-.252*sin(3.31*p)+p*.083,.09+.344*p,sweep)+p*bank*.066
        );
        const reach=.093+.789*p**1.72;
        const flex=(.11+.19*stroke)*p+dip*1.42-lag*p+.42*bend*p;
        bone.rotation.set(
          mix(.428-.259*p+flex,1.257+.195*p,sweep)+impact*.153,
          s*mix(reach,.052-.214*p,sweep)-turn*.111,
          s*(.173*cos(PI*p)-.17*p+flex*.78)-bank*.13,
          'YXZ'
        );
        if(dash) {
          // Draw the wrist in and up, then let the primaries sweep aft.
          // A held dive retains the airfoil instead of furling the feathers.
          const a=bone.position;
          a.x+=dash*(s*(.14+(.967+.192*power)*p)-a.x);
          a.y+=dash*(.065+.397*sin(2.66*p)+(.113+.078*stroke+.111*power)*p+dip*p-a.y);
          a.z+=dash*(.073+.689*p+.074*p*bank+lag*p-a.z);
          blendRotation(bone,dash,.198-.242*p+.82*dip+.134*bend*p,
            s*(.193+.386*p**1.72)-.091*turn,s*(.104*cos(PI*p)-.123*p+flex*.47)-bank*.092);
        }
      }
    }
  };
}
