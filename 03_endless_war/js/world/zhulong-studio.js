// AR-103 / beast05. Hand-built preview for the 5-2 encounter.
// Each rigid part shares one coloured mesh. The neck joins the moving head.
import * as T from 'three';
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z), TAU = 2*Math.PI;
const curve = list => new T.CatmullRomCurve3(list.map(p=>V(...p)));
const {sin,cos,pow} = Math;
export class Shell {
  p=[]; c=[]; index=[];
  point(p, c) {
    this.p.push(...p.toArray()); this.c.push(...c.toArray());
    return this.p.length/3-1;
  }
  loft(n,m,sample) {
    const start=this.p.length/3;
    for(let j=0;j<=n;j++) for(let i=0;i<m;i++) {
      const [p,c]=sample(j/n,TAU*i/m,j,i);
      const a=this.point(p,c), b=start+j*m+(i+1)%m;
      if(j) this.index.push(a-m,b-m,b,b,a,a-m);
    }
  }
  // A swept, tapered strand with continuous normals around its spine.
  strand(path, radius, color, tip=color, n=10,m=6, flat=1) {
    const spline=curve(path), frame=spline.computeFrenetFrames(n,false);
    const c=new T.Color(color), end=new T.Color(tip);
    this.loft(n,m,(t,a,j)=>{
      const r=typeof radius==='function'?radius(t):radius*(1-t*.99);
      return [spline.getPointAt(t).addScaledVector(frame.normals[j],r*cos(a))
        .addScaledVector(frame.binormals[j],r*sin(a)*flat), c.clone().lerp(end,t*t)];
    });
  }
  oval(color,x,y,z,a,b,d,tilt=0) {
    this.loft(8,14,(t,v)=>{
      const h=(t-.5)*Math.PI,u=sin(v)*cos(h)*a,w=sin(h)*b;
      return [V(x+u*cos(tilt)-w*sin(tilt),y+u*sin(tilt)+w*cos(tilt),z+cos(v)*cos(h)*d),new T.Color(color)];
    });
  }
  mesh(keep,mat,name) {
    const geo=keep(new T.BufferGeometry());
    geo.setAttribute('position', new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    geo.setIndex(this.index);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,mat);mesh.name=name;
    return mesh;
  }
}

// Scutes follow the tangent with alternate half-step rows and a raised keel.
function armour(shell,path,rows,neck) {
  const c=curve(path), n=rows*2, m=16;
  const basis=[];
  for(let j=0;j<=n;j++) {
    const t=j/n, d=c.getTangentAt(t), p=c.getPointAt(t);
    const x=neck?V(1,0,0):V().crossVectors(d,V(0,-1,0)).normalize();
    const z=V().crossVectors(x,d).normalize();
    const r=neck ? .88-.27*t : Math.min(1,t*7+.025)*(.84+.09*sin(t*3));
    basis.push((angle,relief=1)=>p.clone().addScaledVector(x,r*sin(angle)*relief).addScaledVector(z,r*cos(angle)*relief));
  }
  const deep=new T.Color(0x991a2c);
  shell.loft(n,m,(_,a,j)=>[basis[j](a),deep]);
  const red=new T.Color(0x861528), light=new T.Color(0xd9423c);
  const pearl=new T.Color(0xffd7ab), shade=new T.Color(0xa7544e);
  for(let j=1;j<n;j+=2)for(let i=0;i<m;i++) {
    const a=TAU*(i+((j>>1)%2)*.5)/m, w=1.07*Math.PI/m;
    const belly=cos(a)>(neck ? .72 : .76);
    const base=belly?shade:red, top=belly?pearl:light;
    const ridge=base.clone().lerp(top,belly ? .9 : .24+.48*(.5+.5*sin(a+j*.37)));
    const k=shell.point(basis[j](a,1.095),ridge);
    for(const [b,offset,h] of [[j-1,0,1.054],[j,-w,1.045],[j+1,-w,1.02],[j+1,w,1.02],[j,w,1.045]]) {
      shell.point(basis[b](a+offset,h),b===j-1?top:b===j+1?base:ridge);
    }
    for(let q=1;q<=5;q++)shell.index.push(k,k+q%5+1,k+q);
  }
}

const ink=0x311520, gold=0xbc6d35, lit=0xffebae;
export function sculpt(face,metal,portrait=null) {
  // Chin, cheekbones, brow, forehead and crown.
  const rings=[[-.88,.04,.11,.49],[-.80,.23,.34,.34],[-.61,.46,.53,.22],
    [-.38,.59,.64,.13],[-.12,.67,.71,.08],[.16,.69,.74,.03],
    [.38,.70,.76,0],[.66,.65,.68,-.04],[.86,.47,.55,-.04],[1,.08,.1,-.04]];
  face.loft(rings.length-1,32,(t,a,j)=>{
    const [y,w,d,z]=rings[j],x=sin(a)*w;
    const h=Math.max(0,cos(a)),bridge=j===4?.111:j===5?.047:0;
    const k=bridge*pow(h,90)+.13*h*sin(a)**2;
    return [V(x,y,z+cos(a)*d+k),new T.Color(0xe49478).lerp(new T.Color(0xffd9b7),h*.82)];
  });
  face.strand([[-.24,-.48,.72],[0,-.45,.789],[.24,-.48,.72]],t=>.026*sin(Math.PI*t)+.004,0x631f29,0x862f34,10);
  face.oval(0xefab84,0,-.165,.807,.078,.169,.093);
  face.strand([[-.084,-.29,.796],[0,-.32,.868],[.084,-.29,.796]],t=>.015*sin(Math.PI*t),0x893626);
  face.strand([[-.12,-.5,.75],[0,-.493,.774],[.12,-.5,.75]],t=>.018*sin(Math.PI*t),0xed9f84);
  face.oval(0x301720,0,.24,-.28,.80,.88,.68);
  face.oval(0x331725,0,.82,.32,.39,.23,.239);
  face.strand([[0,.94,.55],[-.08,.76,.658],[.01,.5,.747],[.095,.37,.77]],.081,0x361b21);
  face.strand([[.18,.92,.55],[.34,.62,.61],[.41,.39,.64],[.38,.30,.68]],.065,0x441c24);
  for(const s of [-1,1]){
    face.oval(0xf2b492,s*.68,-.06,.05,.12,.23,.1,-s*.3);
    if (!portrait) face.strand([[s*.06,.17,.81],[s*.35,.28,.712],[s*.61,.32,.503]],
      t=>.054*sin(.26+2.94*t),ink,ink);
    face.strand([[s*.10,.03,.803],[s*.33,.081,.733],[s*.56,.17,.583]],
      t=>.048*sin(.14+2.98*t),0x301119);
    for(let i=0;i<3;i++)face.strand([[s*.61,.02-i*.09,.46],[s*.5,-.12-i*.08,.59],[s*(.34+i*.055),-.20-i*.10,.72-i*.034]],
      t=>.042*(1-t)+.002,0x902632,0xdf4238,6,5);
    if (!portrait) for(let k=0;k<12;k++){
      const a=k*.51, outer=k>8, dy=.25*cos(a), z=-.68+sin(a)*.55;
      const width=1.18+.81*(.5+.5*sin(k*4.28+s*.4));
      const streak=k===3||k===10;
      const path=[[s*.008,.78+dy*.2,.44],[s*.55,1.06+dy*.6,.08],[s*(1.08+.23*dy),.70+dy,z],
        [s*width,.14+dy*1.75,z-1.02],[s*(width+.24*cos(k)),.05+dy*2.3,z-1.64],
        [s*(width+.42),.31+sin(k)*.74,z-2.16]];
      if(outer)path.splice(2,4,[s*.84,.25,-.12],[s*(1.05+.12*(k-9)),-.43,.25],[s*1.25,-1.1,z+.25],[s*(.92+.16*(k-9)),-1.65,z-.23]);
      face.strand(path,t=>.205*(.83+.31*sin(4*t+.4))*(1-t**4)+.005,
        streak?0xd1bbb2:k%2?0x4b1721:0x190f1d,streak?0xfff6dd:k%2?0xf32d25:0xd21028,21,6,.66);
    }
    for(let i=0;i<3;i++){
      face.strand([[s*.045,.73,.59],[s*.42,.75-i*.06,.54],[s*.70,.60-i*.14,.32],[s*.96,.72-i*.22,.15],[s*1.32,.84-i*.24,-.4]],.105,
       i===2?0xded1ca:ink,i===2?0xffeed5:0x902537);
    }
    metal.strand([[s*.47,.79,.05],[s*.76,1.12,.20],[s*1.18,1.36,.22],[s*1.37,1.73,.01],[s*1.24,2.02,-.14]],.136,gold,lit,14,8);
    metal.strand([[s*.83,1.15,.20],[s*1,1.52,.28],[s*.91,1.78,.25]],.082,gold,lit);
    metal.strand([[s*1.21,1.38,.22],[s*1.56,1.48,.25],[s*1.76,1.72,.2]],.064,gold,lit);
  }
}
export function zhulongStudio(keep) {
  const root=new T.Group(),head=new T.Group(),body=new Shell(),neck=new Shell(),face=new Shell(),accent=new Shell();
  root.name='ZhulongStudio';head.name='ZhulongHead';head.position.set(0,7.6,.55);head.scale.setScalar(1.38);
  const leather=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.14,side:T.DoubleSide}));
  const skin=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide}));
  const bronze=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.48,side:T.DoubleSide}));
  const light=keep(new T.MeshBasicMaterial({color:0xffcb56,toneMapped:false}));
  const path=[];
  for(let j=0;j<=52;j++){
    const t=j/52,a=2.4-t*(TAU*2+.83),r=3.18-t*.89;
    path.push([cos(a)*r,.7+t*1.6,sin(a)*r]);
  }
  path.push([1.36,2.6,2.1],[1.92,2.95,1],[1.63,3.06,-.04],[.83,3.13,-.47],[0,3.32,-.46]);
  armour(body,path,76,false);
  armour(neck,[[0,0,0],[0,1.7,-.18],[0,3.35,0],[0,4.5,0]],13,true);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      neck.strand([[s*.3,4.4,-.08],[s*.96,3.97-i*.24,.14],[s*1.13,3.67-i*.35,.36],
        [s*(.93+i*.04),3-i*.40,.53],[s*(1.3-.12*i),2.68-.40*i,.76]],t=>.30*sin((.18+.82*t)*Math.PI),
        i%2?0xdbbcb2:0x903038,i%2?0xfff4e0:0xfa4c38,10,6,.42);
    }
    neck.strand([[s*.95,3.85,.27],[s*.66,3.23,.74],[s*.23,2.93,.93]],.065,gold,lit);
    neck.oval(0x2cbbc9,s*.87,2.58,.83,.125,.35,.105);
  }
  neck.oval(0x55182a,0,2.85,.81,.42,.61,.31);
  neck.oval(0xd2944a,0,2.85,.92,.36,.54,.29);
  sculpt(face,accent);
  const throat=neck.mesh(keep,leather,'ZhulongNeck');
  const heart=new T.Mesh(keep(new T.OctahedronGeometry(.25,1)),light);
  heart.scale.y=1.65;heart.position.set(0,2.85,1.1);throat.add(heart);
  root.add(body.mesh(keep,leather,'ZhulongCoils'),throat,head);
  head.add(face.mesh(keep,skin,'ZhulongFace'),accent.mesh(keep,bronze,'ZhulongAntlers'));
  const iris=keep(new T.SphereGeometry(1,12,6));
  const eyes=[-1,1].map(s=>{
    const lid=new T.Group();lid.position.set(.30*s,.059,.757);lid.rotation.order='YXZ';
    lid.rotation.y=s*.46;lid.rotation.z=s*.23;
    const eye=new T.Mesh(iris,light);eye.scale.set(.184,.053,.025);lid.add(eye);head.add(lid);
    return lid;
  });
  const dir=V(), up=V(0,1,0);
  throat.position.set(0,3.32,-.46);
  function follow(){
    dir.copy(head.position).sub(throat.position);
    throat.scale.y=dir.length()/4.5;
    throat.quaternion.setFromUnitVectors(up,dir.normalize());
  }
  follow();
  return {root,head,eyes,follow};
}
