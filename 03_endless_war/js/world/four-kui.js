// EW-FOUR.1 · 夔. The planted cloven hoof is the local origin. All authored
// paths are in bind-pose metres, with the storm lance facing forward (+Z).
import * as T from 'three';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=c=>new T.Color(c);
const tau=2*Math.PI, {sin,cos}=Math, clamp=x=>Math.max(0,Math.min(1,x));
const coal=0x201635, fur=0x473464, chin=0x816693, plum=0x604982,
  silver=0xe1d2f9, ash=0x9c85c5, silk=0xd6beef, brass=0xd39f5b,
  edge=0xebd6fa, enamel=0x514087, violet=0x6921bb;

// A periodic strand map along V. Both rich and dark locks use local UVs,
// preserving the anisotropic markings as the mane and tail flex.
function fibers(rand) {
  const w=128, h=128, texels=new Uint8Array(w*h*4);
  const streaks=Array.from({length:w},()=>rand());
  for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++) {
    const a=y*tau/h, f=(x+1.9*sin(a)+1.1*cos(a*2+.4)+w)%w;
    const g=streaks[Math.floor(f)]*.6+streaks[Math.floor(f*.25)]*.4;
    const n=Math.min(255,191+65*g+13*rand()+16*sin(f*tau/16+2*a)+14*sin(7*a+f*tau/8));
    texels[k++]=n;texels[k++]=n;texels[k++]=Math.min(255,n+6);texels[k++]=255;
  }
  const m=new T.DataTexture(texels,w,h);
  m.wrapS=m.wrapT=T.RepeatWrapping;
  m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
  m.needsUpdate=true;
  return m;
}

// One geometry batch per animated joint and surface. Rings are lofted
// through explicit cross-sections; strands use a transported local frame.
class Surface {
  constructor() { this.pos=[];this.rgb=[];this.uv=[];this.idx=[]; }
  patch(rows,cols,point) {
    const start=this.pos.length/3;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const [p,c,u=j/cols,v=i/rows]=point(i,j,j*tau/cols,i/rows);
      this.pos.push(p.x,p.y,p.z);this.rgb.push(c.r,c.g,c.b);this.uv.push(u,v);
      if(i<rows&&j<cols){
        const a=start+(cols+1)*i+j,b=a+cols+1;
        this.idx.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  // y, halfwidth, halfdepth, centre z, tint, centre x
  loft(rows,n=18,grooves=0) {
    this.patch(rows.length-1,n,(i,j,a,v)=>{
      const [y,w,d,z,c,x=0]=rows[i];
      const groove=grooves*cos(7*a+2*v);
      return [V(x+sin(a)*w*(1+groove),y,z+cos(a)*d*(1+groove)),C(c).multiplyScalar(1+groove*2),4*j/n,2*v];
    });
  }
  ball(x,y,z,w,h,d,c,r=0,n=12) {
    this.patch(Math.ceil(n*.62),n,(i,j,a,v)=>{
      const b=(v-.5)*Math.PI,xx=w*sin(a)*cos(b),yy=h*sin(b);
      return [V(x+xx*cos(r)-yy*sin(r),y+xx*sin(r)+yy*cos(r),z+d*cos(a)*cos(b)),C(c).multiplyScalar(.64+.55*v)];
    });
  }
  // points [x,y,z,radius]. The asymmetric gradient gives each tapered
  // lock a dark underside, a lifted tip and fine longitudinal ridges.
  path(points,c,b=c,axis=[1,0,0],ratio=1,steps=7,n=6,ridge=0) {
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const a0=V(...axis).normalize(), base=C(c),end=C(b);
    let center,X,Y,tint,r;
    this.patch(steps,n,(i,j,a,v)=>{
      if(j===0){
        const t=v*(points.length-1),ix=Math.min(points.length-2,Math.floor(t));
        center=curve.getPoint(v);
        const D=curve.getTangent(v);
        Y=V().crossVectors(D,a0);
        if(Y.lengthSq()<1e-7)Y.crossVectors(D,Math.abs(D.y)<.9?V(0,1):V(0,0,1));
        Y.normalize(); X=V().crossVectors(Y,D);
        a0.copy(X);
        r=Math.max(.001,T.MathUtils.lerp(points[ix][3],points[ix+1][3],t-ix));
        tint=base.clone().lerp(end,Math.min(1,v*1.24));
      }
      const l=ridge*(.22*cos(3*a)-.251*cos(2*a)+.249*sin(5*v+2*cos(a)));
      return [center.clone().addScaledVector(X,cos(a)*r).addScaledVector(Y,sin(a)*r*ratio),
        tint.clone().multiplyScalar(1+l),j/n,v];
    });
  }
  mesh(parent,mat,pivot,bend) {
    if(!this.idx.length)return;
    const g=new T.BufferGeometry();
    for(const [name,a,n] of [['position',this.pos,3],['color',this.rgb,3],['uv',this.uv,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(a,n));
    g.setIndex(this.idx);g.translate(-pivot.x,-pivot.y,-pivot.z);g.computeVertexNormals();
    if(bend){
      const attr=g.attributes.position, delta=[[],[]];
      for(let i=0;i<attr.count;i++){
        const ds=bend(attr.getX(i),attr.getY(i),attr.getZ(i));
        for(let j=0;j<2;j++)delta[j].push(...ds[j]);
      }
      g.morphTargetsRelative=true;
      g.morphAttributes.position=delta.map(a=>new T.Float32BufferAttribute(a,3));
    }
    const mesh=new T.Mesh(g,mat);mesh.name=parent.name+'_'+mat.name;
    parent.add(mesh);return mesh;
  }
}

function hoof({hair,metal,glow,solid}) {
  for(const s of [-1,1]){
    metal.loft([[0,.002,.002,.08,coal,.27*s],[0,.253,.68,.08,coal,.27*s],
      [.065,.27,.7,.08,0x453761,.27*s],[.29,.245,.63,.046,0x865aab,.244*s],
      [.51,.19,.43,.012,0x483558,.192*s],[.64,.02,.02,0,coal,.14*s]],12);
    glow.path([[s*.018,.05,.77,.018],[s*.018,.21,.68,.012],[s*.012,.4,.56,0]],0xd294ff,0x8845de);
  }
  solid.loft([[.2,.42,.43,0,coal],[.52,.4,.44,0,coal],[.72,.22,.24,-.02,plum]]);
  // Silver chevron anklet.
  metal.patch(5,20,(i,j,a)=>{
    const r=[.936,1.036,.98,.88,.822,.645][i],y=[.167,.204,.245,.341,.363,.318][i]+.139*Math.abs(cos(a))**5;
    return [V(.491*r*sin(a),y,.609*r*cos(a)+.063),C([coal,ash,silver,ash,edge,coal][i])];
  });
  hair.loft([[.313,.326,.366,0,coal],[.66,.31,.32,-.02,plum],[.89,.22,.23,-.01,coal],
    [1.37,.215,.25,0,fur],[1.88,.265,.32,.04,plum],[2.23,.38,.42,.07,fur],
    [2.57,.47,.48,.11,coal],[2.92,.57,.5,.15,fur],[3.14,.28,.31,0,coal]],18,.04);
  for(let j=0;j<8;j++){
    const a=j*tau/8, p=(y,r,w)=>[r*sin(a),y,r*cos(a)+.04,w];
    hair.path([p(2.75,.32,.1),p(2.39,.413,.177),p(2,.315,.107),p(1.59,.272,0)],coal,plum,[cos(a),0,-sin(a)],.42);
  }
  const vein=[[0,2.39,.54,.014],[-.09,1.93,.37,.027],[.11,1.5,.25,.017],
    [.04,1.35,.254,.016],[-.07,1.12,.238,.02],[.18,.93,.17,.012],[.21,.63,.29,0]];
  glow.path(vein,0xcf8aff,0x862bfd,[0,1,0],1,12,4);
}

function barrel({hair,metal,solid},rand) {
  hair.loft([[2.43,.11,.27,.08,coal],[2.7,.61,.7,.01,fur],[2.93,.87,1.337,-.38,coal],
    [3.16,1.14,1.902,-.692,fur],[3.45,1.32,2.169,-.861,0x392957],
    [3.95,1.47,2.39,-1,fur],[4.44,1.56,2.354,-.94,0x443369],
    [4.82,1.49,2.13,-.81,plum],[5.25,1.254,1.86,-.63,fur],[5.61,1,1.55,-.51,plum],
    [5.94,.83,1.08,-.28,fur],[6.32,.72,.87,-.08,0x35264b],[6.7,.67,.75,.07,coal],
    [7.08,.48,.57,.17,plum],[7.25,.02,.02,.25,coal]],28,.022);
  // Forked bib of short locks. Its centre line follows the chest contour.
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const y=6.48-i*.37,z=[.75,.9,1,1.15,1.26,1.37,1.45,1.42,1.29,1.09][i],w=[.46,.56,.66,.78,.91,1.09,1.14,1.03,.94,.76][i];
      const tip=[.97,1.13,1.24,1.41,1.49,1.46,1.29,1.12,.83,.56][i];
      hair.path([[s*w,y+.36,z-.32,.06],[s*w*.68,y+.12,z-.107,.254],
        [s*w*.32,y-.23,z+.028,.21],[s*.01,y-.607,tip-.024,0]],coal,i%2?0x624b82:0x4d396d,[.8*s,-.65,0],.54,8,7,1);
    }
    for(let j=0;j<5;j++)for(let i=0;i<4;i++){
      const y=5.07-i*.442,z=.7-j*.677,x=[1.29,1.55,1.55,1.4][i]-.08*Math.abs(j-2);
      const e=i===3?.37:0;
      hair.path([[s*(x-.26),y+.36,z,.14],[s*x,y,z-.04,.366],
        [s*(x+.067-e*.36),y-.34,z-.21,.23],[s*(x-.12-e),y-.79,z-.5+rand()*.34,0]],coal,j%2?fur:plum,[0,0,1],.42,7,6,1);
    }
    // Hooked breast trim and suspended energy cartridge.
    const strap=[[s*1.05,5.05,.81,.046],[s*1.16,4.43,1.025,.055],[s*.92,4.08,1.369,.045],
      [s*.24,3.89,1.563,.046],[s*.225,3.83,1.55,.033],[0,3.71,1.444,.041]];
    metal.path(strap,brass,0xffd599,[0,1,0],1,15);
    solid.path(strap.map(([x,y,z])=>[x,y,z-.06,.097]),coal,0x302340,[0,1,0],.79,15);
    solid.path([[s*.83,5.91,.55,.095],[s*1.09,5.32,.944,.105],[s*1.18,4.9,1,.102],
      [s*1.138,4.27,1.13,.069]],0x31203e,0x483243,[1,0,0],.53);
    for(const y of [4.51,4.94]){
      const z=1.054+(4.94-y)*.29;
      metal.path([[-.14,-.13],[-.13,.13],[.126,.126],[.116,-.13],[-.145,-.13]].map(([x,h])=>
        [s*(1.139+x),y+h,z-h*.19,.023]),brass,0xffdd9d,[0,0,1],1,8,5);
    }
  }
}

function vial({metal,glow},s){
  const x=s*1.147;
  metal.loft([[3.28,.01,.01,1.14,coal,x],[3.37,.105,.106,1.14,brass,x],[3.43,.11,.11,1.14,coal,x],
    [3.763,.096,.096,1.14,brass,x],[3.84,.116,.116,1.14,brass,x],[3.89,.047,.05,1.14,coal,x],
    [4.2,.024,.024,1.14,brass,x]],8);
  glow.loft([[3.4,.115,.115,1.14,0xc679ff,x],[3.67,.107,.11,1.14,0x7531cc,x],
    [3.78,.102,.105,1.14,0xc98aff,x]],8);
  for(const sign of [-1,1])metal.path([[x+.099*sign,3.39,1.194,.016],[x+.09*sign,3.78,1.194,.016]],brass,edge,[1,0,0],1,2,4);
}

// Temple fins curl past the cheeks. The bridge and muzzle are a second
// loft (local +Z), leaving the lower jaw free to pull down for the roar.
function face({hair,solid,metal,glow}) {
  hair.loft([[6.68,.21,.3,.47,coal],[6.79,.5,.52,.48,fur],[6.98,.607,.724,.46,plum],
    [7.24,.619,.77,.43,fur],[7.46,.512,.591,.337,0x675180],[7.61,.23,.31,.38,ash],
    [7.68,.01,.01,.3,ash]],24,.009);
  const rows=[[.83,7.116,.49,.42,fur],[1.14,7.06,.441,.362,0x533d6d],[1.39,7.029,.38,.312,0x6c5483],
    [1.636,7.021,.373,.271,chin],[1.78,7,.338,.225,0x9779aa],[1.88,6.997,.28,.158,0x9678a7],
    [1.915,6.994,.126,.089,chin],[1.93,6.97,.01,.002,chin]];
  hair.patch(rows.length-1,22,(i,j,a)=>{
    const [z,y,w,h,c]=rows[i];
    return [V(w*cos(a),y+h*sin(a),z),C(c).multiplyScalar(1+.13*sin(a)),j/11,z];
  });
  // Lip cleft.
  solid.path([[0,6.838,1.836,.017],[0,6.93,1.933,.009],[0,7.011,1.936,.005],[0,7.15,1.846,.002]],coal,fur,[0,1,0],1,6,4);
  for(const s of [-1,1]){
    const side=pts=>pts.map(([x,...args])=>[s*x,...args]);
    solid.path(side([[.282,7.132,1.806,.013],[.237,7.08,1.873,.061],[.175,7.056,1.91,.038],[.115,7.064,1.93,.003]]),coal,0x1d112b,[1,0,0],.69,7);
    hair.path(side([[.34,7.054,1.787,.005],[.294,7.14,1.802,.029],[.227,7.161,1.85,.026],[.122,7.089,1.886,.007]]),silk,ash,[1,0,0],.9,8);
    solid.path(side([[0,6.856,1.849,.016],[.189,6.815,1.792,.03],[.289,6.772,1.66,.022],[.367,6.775,1.488,0]]),coal,coal,[0,1,0],.91,7);
    // Horizontal slit and reflective lid.
    const eye=side([[.211,7.213,1.231,.002],[.31,7.224,1.192,.092],[.412,7.242,1.122,.084],[.559,7.27,.941,.002]]);
    solid.path(eye,0x180e2c,coal,[0,1,0],.72);
    glow.path(eye.map(([x,y,z,r])=>[x+s*.017,y,z+.033,r*.57]),0xffcbff,0xb368ff,[0,1,0],.67);
    solid.ball(s*.352,7.238,1.237,.024,.039,.024,coal,-.3*s,7);
    glow.ball(s*.336,7.251,1.258,.013,.014,.014,0xfff4ff,0,6);
    hair.path(side([[.132,7.285,1.29,.009],[.26,7.327,1.2,.103],[.487,7.392,.989,.143],[.68,7.432,.361,0]]),fur,ash,[0,1,0],.71,9,8,.7);
    hair.path(side([[.207,7.17,1.175,.007],[.364,7.142,1.107,.072],[.517,7.129,.953,.065],[.697,7.094,.508,0]]),plum,0x8468a2,[0,1,0],.72);
    hair.path(side([[.516,7.043,.917,.127],[.587,7,.722,.183],[.696,6.811,.481,.186],[.757,6.501,.404,0]]),fur,0x967bad,[0,1,0],.44,9,7,1);
    hair.path(side([[.431,7.003,1,.08],[.529,6.868,.917,.138],[.608,6.736,.729,.127],[.629,6.53,.64,.002]]),fur,0x705587,[0,1,0],.41,8,6,1);
    metal.path(side([[.481,7.3,.51,.092],[.858,7.104,.176,.207],[1.157,7.097,-.18,.13],[1.25,7.263,-.35,.047],[1.195,7.36,-.412,0]]),
      0x493462,0xc4a3e7,[0,1,0],.92,13,9,.62);
    metal.path(side([[.594,7.37,.614,.016],[.852,7.294,.288,.033],[1.133,7.216,-.101,.02],[1.228,7.242,-.303,0]]),fur,silk,[0,1,0],1,10,4);
    hair.path(side([[.49,7.12,.129,.088],[.746,6.995,-.283,.221],[.812,6.936,-.712,.176],[.774,6.789,-1.152,0]]),fur,ash,[0,1,0],.58);
    for(let j=0;j<4;j++){
      const h=.096*j;
      hair.path(side([[.035+.048*j,7.49+h*.91,1.097-j*.15,.022],[.233+.031*j,7.57+h*.67,.79-j*.11,.149],
        [.564+.097*j,7.423+h*.58,.291-j*.213,.131],[.742+.108*j,7.472+h*.78,-.06-j*.309,.067],
        [.792+.12*j,7.584+h*.73,-.136-j*.302,0]]),plum,j%2?ash:silk,[0,1,0],.52,12,7,1);
    }
    hair.path(side([[.069,7.43,1.01,.039],[.112,7.709,.588,.164],[.38,7.932,.18,.09],
      [.704,7.865,-.155,.034],[.676,7.796,-.247,0]]),ash,silver,[1,0,0],.65,14,7,1);
  }
  hair.path([[0,7.343,1.282,0],[0,7.542,.93,.157],[0,7.767,.42,.22],[.145,7.906,-.01,.072],
    [.118,7.794,-.378,0]],ash,edge,[1,0,0],.52,10,8,1);
}
function chinRig({hair,solid}) {
  solid.ball(0,6.821,1.371,.308,.138,.427,0x220e2b);
  solid.ball(0,6.773,1.505,.251,.055,.267,0x9d547d);
  hair.path([[0,6.708,.581,.368],[0,6.639,1.066,.326],[0,6.684,1.523,.297],[0,6.742,1.726,.247],[0,6.769,1.832,0]],
    coal,0x9177a9,[1,0,0],.527,12,14,.18);
  for(const s of [-1,0,1]){
    hair.path([[.157*s,6.619,1.634,.065],[.117*s,6.509,1.579,.112],[.106*s,6.364+.046*s*s,1.412,0]],chin,fur,[1,0,0],.7,7);
    if(s)solid.path([[.187*s,6.71,1.678,.04],[.196*s,6.776,1.685,0]],ash,edge,[1,0,0],1,2);
  }
}

function locks({hair,glow},rand) {
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const y=7.59-j*.54,x=.977+.145*j,z=-.116-j*.123;
      const arc=[[s*x*.51,y+.087,z+.025,.006],[s*x,y+.027,z-.521,.011],
        [s*(x+.081),y-.147,z-1.139,.017],[s*(x+.251),y+.045,z-1.381,.011],
        [s*(x+.361),y-.023,z-1.786,.021],[s*(x+.29),y-.175,z-2.177,.008],
        [s*(x+.473),y-.111,z-2.438,.009],[s*(x+.519),y-.289,z-2.771,0]];
      glow.path(arc,0x9a46ff,0xf0acff,[0,1,0],1,15,4);
    }
    // Short ruff turns in towards the breastplate.
    for(let i=0;i<5;i++){
      const x=.45+i*.126, f=i*.417;
      hair.path([[s*.42,7.53,.09-i*.191,.06],[s*(x+.037),7.062,.115-i*.21,.195],
        [s*(x+.072),6.58-.162*sin(f),.403-i*.178,.25],[s*(x+.286),6.222-.119*sin(f),.492-i*.198,.197],
        [s*(x+.104+.243*sin(f)),5.957-i*.087,.589-i*.188,.138],[s*(x+.341+.189*cos(f)),5.682-i*.123,.808-i*.12,0]],
        i%2?plum:ash,i%2?0xc4aff4:0xf4eaff,[1,0,0],.68,17,8,1);
    }
    // Wisps fan out above the shoulder guards.
    for(let j=0;j<3;j++){
      const x=.619+j*.09,y=6.99-.467*j;
      hair.path([[s*x,y+.315,-.302,.071],[s*(x+.264),y,-.51,.218],
        [s*(x+.644),y-.136,-.753,.144],[s*(x+.793),y-.064,-1.04,.071],
        [s*(x+.787),y+.094,-1.262,0]],plum,silk,[0,1,0],.626,11,7,1);
    }
    for(let j=0;j<6;j++){
      const a=.106+j*.177, y=7.881-.345*j, z=.208*j, fade=j*.142;
      hair.path([[s*a*.37,y+.061,.268-z,.033],[s*(a+.122),y-.169,-.724-z,.309],
        [s*(a+.14),y-.323,-1.06-z*1.37,.238],[s*(a-.111),y-.436,-1.233-z*1.54,.263],
        [s*(a-.314),y-.697,-1.255-z*1.812,.136],[s*(a-.193),y-.901,-1.282-z*2,0]],
        plum,j%2?silk:0xf4eaff,[1,0,0],.911,16,8,1);
      hair.path([[s*a*.811,6.831-fade,-.443-z,.126],[s*(a+.154),6.14-fade,-1.084-z,.261],
        [s*a,5.751-fade,-1.742-z,.318],[s*(a-.279),5.392-fade,-2.313-z,.195],
        [s*(a-.13),4.931-fade,-2.589-z,0]],fur,j%2?0xa684e3:silk,[1,0,0],.832,13,7,.97);
    }
    // Flow from the crown down the dorsal line. Two thin streamers and one
    // broad overlapping lock per row avoid the silhouette of a solid hump.
    for(let layer=0;layer<6;layer++)for(let j=0;j<3;j++){
      const x=[.141,.44,.689,.806,.955,1.087][layer],y=7.83-.31*layer-.103*j;
      const h=.093+rand()*.312, z=-1.17-layer*.393-j*.502-.319*rand(), w=j===1?.063:.263;
      const col=[silver,0xd0b9f1,0xdbc4ff,0xf0dcff,0xf0e0ff][(layer+j)%5];
      hair.path([[s*x*.44,y+.26*layer,.343,.02],[s*x*.97,y+.043,-.477,w*.81],
        [s*(x+.09),y-.344,z*.53,w],[s*(x+.023),y-.393+h,z*.732,w*.76],
        [s*(x+.159),y-.343+h,z*.929,w*.284],[s*(x+.207),y-.596+h*.57,z,0]],
        layer%2?0x8161a6:0xab89d8,col,[.48*s,.82,0],.73,17,j===1?5:8,1);
    }
  }
}
function plume({hair},rand) {
  for(let j=0;j<14;j++){
    const a=j*tau/14, x=cos(a), y=sin(a), w=.137+rand()*.095;
    const f=.475+rand()*.156, shift=.154*cos(3*a);
    hair.path([[.11*x,4.497+.113*y,-2.96,.018],[.31*x,4.034+.35*y,-3.733,w],
      [.534*x-.099,3.175+.03*y,-4.081-.451*y,w],[.528*x-.53,2.165-.369*y,-3.72-.378*y,w],
      [.5*x-1.02,1.673-.429*y+shift,-2.58-.071*y,w],[.452*x-1.259,1.215-.361*y,-1.891+.414*y,w*.826],
      [.369*x-1.183,f+.211-.164*y,-1.746+.315*y,w*.701],[.216*x-.915,f+.059*y,-1.961+.134*y,w*.542],[-.556+.222*x,f+.043+shift,-2.226+.146*y,w*.293],[-.343+.144*x,f+.264*rand()+.152,-2.492+.197*y,.003]],
      ash,j%3===0?0xb5a4dd:j%3===1?0xe4d5ff:0xfff6ff,[x,y,0],.736,31,7,1);
  }
}

// Shoulder guards sit at a cant. Their stamped three-stripe sigil and
// exposed edges follow the same surface as the indigo lamellae.
function saddle({solid,metal,hair},s) {
  for(let j=0;j<5;j++){
    const x=1.878-j*.128,y=5.13-j*.13,z=.265-j*.63;
    hair.path([[s*(x-.739),y,-.22+z,.175],[s*(x-.163),y-.481,z+.173,.41],
      [s*x,y-1.07,z-.244,.37],[s*(x+.151),y-1.646,z-.63,.218],
      [s*(x-.046),y-2.284+j*.056,z-.533,0]],coal,j%2?0x8b44c7:0x483176,
      [0,0,1],.586,13,7,.9);
  }
  for(let j=0;j<4;j++){
    const x=1.814-.147*j,y=5.14-.228*j,z=-.509-.504*j;
    hair.path([[s*(x-.627),y+.07,z,.074],[s*(x-.023),y-.147,z-.095,.292],
      [s*(x+.304),y-.82,z-.703,.389],[s*(x+.457),y-1.12,z-1.296,.196],
      [s*(x+.358),y-1.628,z-1.711,0]],fur,j%2?0x492f80:0x8d51cc,[0,1,0],.64,13,7,.82);
  }
  const at=(u,v,offset=0)=>[s*(1.03+1.49*v-.517*v*v+.093*cos(u*2.61)+offset),
    5.976-1.851*v-.135*u*u+.33*u*v,.32-1.351*v+.76*u*(.627+.42*v)];
  const line=(uv,c,w=0.027,h=.03)=>metal.path(uv.map(([u,v])=>[...at(u,v,h),w]),c,edge,[1,0,0],.84,uv.length*2,5);
  solid.patch(8,8,(i,j,a,v)=>[V(...at(j*.25-1,v)),C([0x2d1c57,enamel,0x392874,0x574485,0x352166,0x302252,0x43336e,0x382357,0x311c52][j])]);
  for(const sign of [-1,1]){
    line([[.91*sign,0],[sign,.32],[sign,.75],[sign,1]],ash,.058);
    line([[.85*sign,0],[.88*sign,.33],[.92*sign,1]],brass,.013);
  }
  line([[-1,1],[-.43,1],[.05,1],[.68,1],[1,1]],edge,.04);
  for(let j=0;j<3;j++)line([[-.329,.726+j*.053],[.011,.726+j*.053],[.325,.726+j*.053]],silver,.024,.018);
  const belt=[[s*1.73,5.3,-.674,.095],[s*1.667,4.993,-1.748,.095],[s*1.526,4.825,-2.48,.093],
    [s*1.29,4.79,-2.961,.093],[s*.457,4.67,-3.37,.097],[0,4.661,-3.407,.095]];
  solid.path(belt,coal,0x33243f,[0,1,0],.531,14);
  for(const sign of [-1,1])
    metal.path(belt.map(([x,y,z])=>[x+.036*s,y+.082*sign,z-.017,.019]),brass,0x99633a);
  for(let i=0;i<5;i++){
    const [x,y,z]=belt[i];metal.ball(x+.05*s,y,z-.043,.034,.037,.038,brass,0,6);
  }
  // Twin concentric resonators embossed into the pauldrons.
  const disc=(a,r,d)=>V(1.587,.0,0).addScaledVector(V(.879,.463,.116),d)
    .addScaledVector(V(-.454,.886,-.096),cos(a)*r)
    .addScaledVector(V(-.153,.011,.987),s*sin(a)*r);
  const rows=[[.01,0,coal],[.689,0,coal],[.732,.064,edge],[.689,.13,ash],[.645,.151,coal],
    [.605,.166,ash],[.557,.194,enamel],[.437,.228,coal],[.413,.252,ash],[.36,.253,coal],
    [.321,.288,plum],[.222,.314,0x331762],[.01,.33,coal]];
  metal.patch(rows.length-1,32,(i,j,a)=>{
    const [r,d,c]=rows[i],p=disc(a,r,d);
    p.x*=s;p.y+=5.427;p.z-=.933;
    return [p,C(c).multiplyScalar(.93+.15*sin(6*a))];
  });
}
function orbit({glow},s) {
  for(const [rad,h,tilt,thick] of [[.534,.224,.14,.021],[.416,.269,0,.013],[1.032,.297,-.42,.01]]){
    const pts=[];
    for(let i=0;i<=32;i++){
      const a=i*tau/32, x=h+.146+tilt*cos(a);
      pts.push([s*(1.59+.862*x-.454*rad*cos(a)-.153*rad*sin(a)),
        5.43+.48*x+.886*rad*cos(a),-.933+.116*x+rad*sin(a),thick]);
    }
    glow.path(pts,0x8a31fe,0xd698ff,[1,0,0],1,32,4);
  }
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    glow.ball(s*(1.956-.243*cos(a)),5.62+.481*cos(a),-.87+.55*sin(a),.027,.027,.027,0xf3afff,0,4);
  }
}

function spear({metal,glow,solid}) {
  const shaft=[[0,4.718,1.22,.134],[0,5.027,1.86,.105],[0,5.411,2.499,.062]];
  metal.path(shaft,coal,0x8061ab,[1,0,0],1,4,9);
  const ring=(y,z,r,c,d)=>{
    metal.path([[0,y-.06,z-.1,r*.63],[0,y-.013,z-.027,r],[0,y+.023,z+.04,r],[0,y+.044,z+.077,r*.64]],c,d,[1,0,0],1,5,9);
  };
  ring(4.912,1.619,.146,ash,edge);
  ring(5.226,2.202,.131,brass,edge);
  ring(5.304,2.346,.124,ash,edge);
  for(const s of [-1,1]){
    const blade=[[s*.058,5.339,2.36,.042],[s*.171,5.416,2.47,.079],
      [s*.166,5.533,2.733,.089],[s*.084,5.754,3.072,.038],[s*.009,5.948,3.392,0]];
    metal.path(blade,ash,silver,[1,0,0],.66,8,4);
    glow.path(blade.map(([x,y,z,w])=>[x*.916,y+.046,z,w*.483]),0x6829fc,0xf8c4ff,[1,0,0],1,12,4);
  }
  glow.path([[0,5.382,2.387,.059],[0,5.525,2.65,.089],[0,5.96,3.407,0]],0xe6aaff,0x8421ff,[1,0,0],.88,6,5);
  solid.ball(0,4.814,1.453,.273,.273,.124,violet);
  glow.ball(0,4.814,1.535,.223,.223,.116,0xefc3ff);
}

function lightning({glow},rand) {
  // Main filaments fork outwards from the spear wound, over either
  // deltoid and on to the shoulder disks, mane and feathered barding.
  for(const s of [-1,1]) {
    const paths=[
      [[0,4.8,1.64],[.73,5.171,1.234],[1.16,5.314,.87],[1.66,5.52,.49],[1.777,5.77,-.512],
        [1.98,5.679,-.962],[1.759,5.657,-1.658],[1.536,5.75,-2.324],[1.686,5.73,-2.711]],
      [[0,4.795,1.645],[.937,4.699,1.283],[1.316,4.717,1.089],[1.669,4.773,.442],[1.938,4.652,-.132],
        [2.031,4.536,-.659],[2.046,4.728,-1.533],[2.138,4.273,-2.138],[2.257,4.143,-2.832],[2.104,3.89,-3.324]],
      [[.21,4.58,1.586],[.663,4.263,1.436],[1.161,4.094,1.247],[1.518,3.77,.746],
        [1.814,3.556,.153],[1.817,3.343,-.758],[1.615,3.127,-1.322],[1.263,3.086,-2.218]],
      [[.24,4.88,1.586],[.759,5.537,1.077],[.839,6.033,.65],[1.276,6.399,.134],
        [1.367,6.518,-.398],[1.35,6.813,-.723],[1.56,6.773,-1.441]],
    ];
    for(const path of paths) {
      const pts=[];
      for(let i=1;i<path.length;i++){
        const [x,y,z]=path[i-1],[b,c,d]=path[i],w=.044*(1-(i-1)/path.length);
        pts.push([s*x,y,z,w],[s*((x+b)*.5+rand()*.213-.106),(y+c)*.5+.292*rand()-.146,(z+d)*.5+.198*rand()-.099,w*.59]);
      }
      const [x,y,z]=path.at(-1);pts.push([s*x,y,z,0]);
      glow.path(pts,0xfaabff,0x9226ff,[0,1,0],1,pts.length*2,4);
      for(let j=3;j<pts.length-2;j+=4){
        const [x,y,z]=pts[j],dy=rand()>.5?.265:-.287;
        glow.path([[x,y,z,.012],[x+s*.108,y+dy,z-.157,.012],[x+s*.15,y+dy*.8,z-.305,.008],
          [x+s*.138,y+dy*1.526,z-.721,0]],0xdd7fff,0xae56fe,[0,1,0],1,6,4);
      }
    }
  }
  for(const s of [-1,1])for(const target of [
    [1.87,5.72,-.371],[1.16,6.13,.441],[.364,6.64,.798],[1.721,4.033,.523],[.453,3.868,1.294],[1.04,4.387,.941]]){
    const [x,y,z]=target,pts=[];
    for(let i=0;i<=12;i++){
      const f=i/12;
      pts.push([s*(x*f+(rand()-.5)*.148),4.811+(y-4.811)*f+(rand()-.5)*.167,1.654+(z-1.654)*f*f,
        (.042+rand()*.013)*(1-f)+.002]);
    }
    glow.path(pts,0xffdfff,0x982aff,[0,1,0],1,15,4);
    const [a,b,c]=pts[4];
    glow.path([[a,b,c,.016],[a+.212*s,b+.04,c,.014],[a+.265*s,b+.161,c-.074,.008],[a+.401*s,b+.217,c-.264,0]],0xfabaff,0x8e43ff,[0,1,0],1,6,4);
  }
}

function aurora(node) {
  const n=64, pixels=new Uint8Array(n*n*4);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++){
    const d=Math.hypot(x-31.5,y-31.5)/32;
    pixels[k++]=233;pixels[k++]=102;pixels[k++]=255;
    pixels[k++]=255*clamp(1-d)**3;
  }
  const map=new T.DataTexture(pixels,n,n);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  const aura=new T.Sprite(mat);aura.name='KuiLanceGlow';aura.position.set(0,.082,.151);node.add(aura);return aura;
}

export function create(){
  let seed=799101;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const root=new T.Group(); root.name='KuiStormGuardian';
  const standard=(name,roughness,metalness,map=null)=>new T.MeshStandardMaterial({
    name,vertexColors:true,side:T.DoubleSide,roughness,metalness,map,
  });
  const mat={
    hair:standard('Fleece',.77,.055,fibers(rand)),
    solid:standard('Leather',.623,.082),
    metal:standard('Silver',.375,.37),
    glow:new T.MeshBasicMaterial({name:'Amethyst',side:T.DoubleSide,vertexColors:true}),
  };
  // Rim lighting is evaluated on the deformed surface, so grazed edges
  // stay bright in both the orthographic arena and the turnaround viewer.
  const rim={value:1};
  for(const m of [mat.hair,mat.solid,mat.metal]){
    m.onBeforeCompile=shader=>{
      shader.uniforms.kuiCharge=rim;
      shader.fragmentShader='uniform float kuiCharge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float facing=abs(dot(normal,geometryViewDir));
        float edge=pow(max(1.0-facing,0.0),3.6);
        float broad=pow(max(1.0-facing,0.0),1.9);
        outgoingLight+=kuiCharge*(vec3(0.40,0.096,0.71)*edge+vec3(0.062,0.011,0.18)*broad);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=> 'kui-rim-1';
  }
  function joint(name,parent,pivot,shape,bend=null){
    const g=new T.Group();g.name='Kui'+name;
    const origin=V(...pivot);g.position.copy(origin).sub(parent.origin||V());
    parent.add(g);g.origin=origin;
    const batch={};
    for(const key in mat)batch[key]=new Surface();
    shape(batch);
    for(const key in mat){
      const mesh=batch[key].mesh(g,mat[key],origin,bend);
      if(bend&&mesh){
        if(!g.weights)g.weights=mesh.morphTargetInfluences;
        else mesh.morphTargetInfluences=g.weights;
      }
    }
    return g;
  }
  const limb=joint('Leg',root,[0,0,0],hoof);
  const body=joint('Torso',root,[0,2.643,0],b=>barrel(b,rand));
  const head=joint('Head',body,[0,6.721,.137],face);
  const jaw=joint('Jaw',head,[0,6.724,.722],chinRig);
  const cap=joint('Mane',head,[0,7.381,0],b=>locks(b,rand),(x,y,z)=>{
    const f=clamp(-z*.259)**1.48, g=clamp(-y*.46);
    return [[.35*f,.31*f,.087*g],[.21*g,.082*g,-.148*f]];
  });
  const tail=joint('Tail',body,[0,4.196,-3.127],b=>plume(b,rand),(x,y,z)=>{
    const f=clamp(-y*.249)**1.31;
    return [[1.137*f,.065*f,.43*f],[.73*sin(f*5)*f,1.778*f*f,-1.2*f]];
  });
  const lance=joint('Lance',body,[0,4.812,1.45],spear);
  const light=aurora(lance);
  const charge=joint('Thunder',body,[0,4.811,1.655],b=>lightning(b,rand));
  const bells=[];
  for(const s of [-1,1]){
    const wing=joint('Mantle'+s,body,[s*1.28,5.522,-.581],b=>saddle(b,s));
    const halo=joint('Halo'+s,wing,[s*1.59,5.43,-.933],b=>orbit(b,s));
    const charm=joint('Charm'+s,body,[s*1.139,4.194,1.133],b=>vial(b,s));
    bells.push({wing,halo,charm,s});
  }
  function animate({t=0,move=0,wind=0,hit=0,recover=0,hurt=0,down=0,still=false,id=''}={}){
    // Telegraph weights are supplied by the battle clock. Secondary
    // channels sample the same time instead of integrating variable dt.
    if(still)t=0;
    const roar=id==='kui_roar'||id==='kui_bolts'||id==='big';
    const lunge=id==='kui_spear'||id==='small';
    const hop=id==='kui_hopslam';
    const f=still?0:1,breath=f*sin(2.55*t),gait=move*f*Math.abs(sin(t*5.8));
    const bow=wind*(roar?-.085:hop?.183:.16)+hit*(roar?-.166:lunge?.317:.187);
    const lift=.036*breath+.336*gait-.401*wind-.234*hit-.189*hurt-.761*down+.024*recover;
    limb.scale.y=1+lift*.364;
    body.position.y=2.643+lift;
    body.position.z=hit*(lunge?.284:.102)-wind*.059;
    body.rotation.set(.009*breath+bow-.083*hurt+.192*down,
      .025*f*sin(t*1.8)-wind*.116+hit*.031,.018*f*sin(t*2.201)+.058*hurt+.117*down);
    head.rotation.set(.024*breath+(roar?-.229:.272)*wind+(roar?-.375:.141)*hit-.159*hurt+.49*down,
      .046*f*sin(1.82*t)+wind*.079-hit*.051,.026*breath-.097*hurt+.058*recover);
    jaw.rotation.x=.006+.005*breath+.136*wind+(roar?.596:.211)*hit+.064*hurt+.101*recover;
    cap.weights[0]=.283*f*sin(3.45*t)+.343*wind+.554*hit-.192*recover;
    cap.weights[1]=.224*f*cos(2.65*t)+.496*wind+.369*hit;
    tail.rotation.z=-.121+.091*f*sin(1.817*t)+.128*wind-.091*hit;
    tail.weights[0]=.025+.39*f*sin(1.99*t-.81)+.337*hit-.12*hurt;
    tail.weights[1]=.037+.027*f*sin(2.22*t)+.366*wind+.341*hit+.48*down+.147*hurt;
    lance.rotation.x=.148*wind+.08*hit+.017*breath;
    charge.scale.setScalar(.988+.019*f*sin(15*t)+.045*wind+.086*hit);
    rim.value=(.727+.096*breath+.363*wind+.544*hit)*(1-.813*down);
    charge.visible=down<.64;light.visible=charge.visible;
    light.scale.setScalar(2.467+.185*breath+1.36*wind+2.24*hit);
    light.material.opacity=.69+.091*f*sin(17*t)+.227*hit;
    mat.glow.color.setScalar((1-down*.802)*(1.172+.164*f*sin(15*t)+.64*wind+1.23*hit));
    mat.hair.emissive.setHex(0xaa62ff).multiplyScalar(.061*wind+.106*hit+.182*hurt);
    for(const {wing,halo,charm,s} of bells){
      wing.rotation.z=s*(.032*breath+.097*wind+.214*hit-.108*down);
      wing.rotation.x=.093*wind+.156*hit-.049*recover;
      halo.rotation.x=f*.332*t+s*.263*wind;
      halo.scale.setScalar(.976+.032*breath+.131*wind+.212*hit);
      halo.visible=down<.48;
      charm.rotation.x=.092*f*sin(t*2.96+s*.462)+.364*wind-.573*hit+.236*recover;
      charm.rotation.z=s*(.084*f*cos(t*2.22)+.16*hit);
    }
  }
  animate();
  return {root,animate};
}
