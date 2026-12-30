// Feather groups share an articulated shoulder, but fold and twist
// individually along the wrist. Folded quills lie down the back; the spread
// sweeps from leading edge to tips on launch and reverses in a dive.
import { Vector3 } from '../../vendor/three/three.module.js';
import { paint, sides, clamp, smooth } from './rig.js?v=r51';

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
  const n=detail && r.high ? 10 : r.low ? 5 : 7;
  const cols=r.high && detail?6:4;
  function point(u,t) {
    const q=u*2-1, a=PI*t;
    // Retain a broad, soft vane across most of the shaft. The outer
    // flight feathers taper further, the coverts close with a rounded tip.
    const tip = Math.max(0,1-t*t)**(detail ? .74 : .46);
    const bulge = (.28+.91*sin(PI*(.065+.685*t)**.86))*tip;
    const split=r.low||t<.5 ? 0 : .073*width*bulge*q*sin(17*t+i*.74);
    const thickness=.203*width*(1-t*t);
    const arch=sin(a)*width*.27;
    const x=x0+curve*t*t+(q*.96-.08)*width*bulge+split;
    const y=y0+arch-(q*q+.18*q)*thickness-.036*t*t-.035*t*t*t*width;
    const z=z0+t*length-.079*width*Math.abs(q)*sin(a);
    // Layered occlusion at the roots and a soft ridge along the shaft
    // survive the mobile mesh even where individual barbs are subpixel.
    const ridge=1-Math.abs(q);
    const value=(.45+.53*t+.09*cos(i*2.17))*(1-.5*q*q+.21*ridge**4);
    return [x*s,y,z,value];
  }
  r.patch(bone,mat,cols,n,point,s>0);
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
  const size = .923+.621*p-.083*sin(PI*p)+.075*sin(i*3.4);
  const width = (.179+.095*p)*(r.low?1.29:1);
  let height= .015*sin(i*2.34);
  // Primary and secondary flight feathers.
  plume(r,bone,s,i,i%3===0?down:primaries,0,height,-.041,size,width,curl,
    i%3===0?highlight:ivory,true);
  height+=.048;
  plume(r,bone,s,i+1,down,.043,height,.006,size*.761,width*.857,curl*.66,
    outer?trim:highlight,false);
  // Overlapping, shorter coverts.
  height+=.046;
  plume(r,bone,s,i,linen,0,height,-.076,size*.599,width*.886,curl*.46,
    ivory,false);
  if(!r.low) {
    plume(r,bone,s,i+2,pearl,.078,height+.022,.025,size*.397,width*.613,curl*.31,
      ivory,false);
  }
  plume(r,bone,s,i+3,ivory,-.017,height+.053,-.104,size*.41,width*.799,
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
    return [0,(.079+.083*sin(a))*taper,(.046+.167*cos(a))*taper,
      .74+.12*sin(a)+.086*sin(11*PI*v),...leading(v)];
  },s<0);
  for(let i=0;i<count;i++) {
    const p=i/(count-1);
    plume(r,bones[i],s,i,linen,.009,.169,-.111,.446,.169,
      .122*(1-p*.43),highlight,false);
    if (!r.low) plume(r,bones[i],s,i,linen,.046,.011,-.123,.365,.184,
      .09,linen,false);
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
  return (time,turn,pitch,boost,wind,open,impact,reduced,power)=>{
    const wave = reduced ? .14 : 1;
    const dive=clamp(-pitch)*wind;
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
      for(let i=0;i<bones.length;i++) {
        const p=i/(bones.length-1), bone=bones[i];
        const lift=smooth(clamp((open-.23*p)/.77));
        const sweep=mix(1,fold,lift);
        const spread=.139+(1.647+.21*power)*p;
        const bank=turn*s;
        const dip=wave*.028*sin(time*5.29-p*2.7);
        bone.position.set(
          s*mix(spread,.112+.249*p,sweep),
          mix(.051+.497*sin(2.4*p)+.074*p*p+.111*stroke*p+.37*power*p*p,
            .023+.346*sin(2.34*p),sweep)+dip*p,
          mix(.014-.252*sin(3.31*p)+p*.083,.096+.16*p,sweep)+p*bank*.066
        );
        const reach=.107+.736*p**1.73;
        const flex=(.11+.19*stroke)*p+dip*2;
        bone.rotation.set(
          mix(.377-.157*p+flex,1.298+.17*p,sweep)+impact*.153,
          s*mix(reach,.063-.137*p,sweep)-turn*.111,
          s*(.173*cos(PI*p)-.17*p+flex*.78)-bank*.13,
          'YXZ'
        );
      }
    }
  };
}
