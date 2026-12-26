// EW-FOUR · Nest guardian. Granite blocks, overlapping bronze scutes and
// a translucent-looking crystal keel. Each articulated part is batched once.
import * as T from 'three';

function relief(rand) {
  const n=256, data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const u=x*Math.PI/128,v=y*Math.PI/128,i=(x+y*n)*4;
    const s=Math.sin(4*u+2*Math.sin(v*9)+Math.sin(21*u+v*10)*.5)+Math.cos(v*7+2*Math.sin(u*4));
    const vein=Math.abs(s)<.06, spot=rand();
    const d=(vein?155:spot<.016?103:217)+s*10+rand()*25;
    data.set([d,d,d,255],i);
  }
  const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;return tex;
}
export function create(){
  const root=new T.Group();root.name='NestTitan';
  let seed=11;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rock=new T.MeshStandardMaterial({map:relief(rnd),vertexColors:true,roughness:.83,metalness:.12,flatShading:true});
  const fire=new T.MeshBasicMaterial({vertexColors:true});
  const gold=0xc88139, iron=0x453337, hide=0x685458, bone=0xe6c9b0, soot=0x30252c;
  const bank=new Map();
  function joint(parent,name,x=0,y=0,z=0){
    const j=new T.Group();j.position.set(x,y,z);j.name=name;parent.add(j);return j;
  }
  // Polygonal loft. Profiles carry their own bevel colour, eccentricity
  // and offset so every scute has a worn rim and a pitched centre.
  function shape(g,x,y,z,w,d,rows,c,n=8,rx=0,ry=0,rz=0,lit=false){
    if(!bank.has(g))bank.set(g,[[],[]]);
    const dest=bank.get(g)[+lit],q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),base=new T.Vector3(x,y,z);
    const rs=Array.from({length:n},()=>.93+.13*rnd());
    let prev;
    for(const [h,wk,dk=wk,off=0,ink=c,cx=0] of rows){
      const ring=rs.map((r,i)=>{
        const a=(i+.5)*2*Math.PI/n;
        return new T.Vector3(cx+r*w*wk*Math.sin(a),h,off+r*d*dk*Math.cos(a)).applyQuaternion(q).add(base);
      });
      if(prev) for(let i=0;i<n;i++){
        const j=(i+1)%n,k=new T.Color(ink).multiplyScalar(.83+rnd()*.35);
        function face(a,b,c){
          const tint=lit?.59+.67*rnd():.89+.22*rnd();
          for(const p of [a,b,c])dest.push(p.x,p.y,p.z,k.r*tint,k.g*tint,k.b*tint,p.x*.88+p.z*.42,p.y*.9-p.z*.55);
        }
        if(prev[i].distanceToSquared(prev[j])>1e-9)face(prev[i],prev[j],ring[i]);
        if(ring[i].distanceToSquared(ring[j])>1e-9)face(prev[j],ring[j],ring[i]);
      }
      prev=ring;
    }
  }
  const block=(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,n=8)=>shape(g,x,y,z,w,d,
    [[-h,0],[-h,.63,.67],[-h*.57,.96],[h*.2,1],[h*.74,.81],[h,.45],[h,0]],c,n,rx,ry,rz);
  function scale(g,x,y,z,w,d,rx,rz){
    shape(g,x,y,z,w,d,[[-.13,0],[-.115,.96,.91,0,iron],[-.085,1,1,0,gold],[.01,.98,.99,0,0x774122],[.045,.91,.91,0,0xb78340],[.095,.85,.84,0,0x598180],[.16,.48,.65,-.04,0x537373],[.195,0,0,-.08,0x79958a]],iron,6,rx,0,rz);
  }
  function gem(g,x,y,z,w,h,rx,rz){
    const k=joint(g,'Crystal',x,y,z);k.rotation.set(rx,0,rz);
    shape(k,0,0,0,w*1.18,w*1.28,[[-.06,0],[.02,1],[.13,.86,1,0,gold],[.18,.6,.7,0,0x643325],[.19,0]],iron,6);
    shape(k,0,.09,0,w,w*1.16,[[0,0],[.02,.62],[.28*h,.96,.8,0,0xc63620],[.34*h,.91,.86,0,0xff9032],[.54*h,1,1,0,0xc82612],[.62*h,.9,.86,0,0xff763a],[h,0,0,-.07,0xff4b25]],iron,6,0,0,0,true);
    shape(k,0,.1,.84*w,.06*w,.03,[[.22*h,0],[.47*h,1],[.615*h,0]],0xffdf80,4,0,0,0,true);
  }
  const body=joint(root,'Carapace',0,1.79,0),head=joint(body,'Skull',0,.06,1.14);
  block(body,0,-.09,0,1.06,.81,1.52,soot);
  for(let i=0;i<5;i++)block(body,0,-.36,1-i*.43,.84-i*.04,.51,.49,i%2?hide:0x544345,.2);
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)block(body,s*.78,-.15,.99-.36*i,.32,.62,.53,i===2||i===3?bone:hide,.4,0,s*.14);
    for(let i=0;i<5;i++){
      const a=(i-1.65)*.38;
      scale(body,s*.93,.41-.34*a*a,.94-i*.5,.46,.55,-.54*a,-s*.84);
      scale(body,s*.51,.72-.41*a*a,1.08-i*.54,.48,.59,-.58*a,-s*.42);
    }
    for(let i=0;i<3;i++)gem(body,s*.56,.68-.027*i,1.11-.52*i,.153,.53-.057*i,-.67,s*-.3);
  }
  for(let i=0;i<7;i++){
    const a=(i-2)*.36;
    scale(body,0,.84-.37*a*a,1.17-i*.44,.45,.48,-a*.74,0);
    gem(body,0,.89-.42*a*a,1.16-i*.44,.204-.012*i,.63-.053*i,-.73-i*.129,0);
  }
  block(head,0,0,.12,.62,.53,.56,iron);
  block(head,0,-.26,.39,.4,.31,.34,soot);
  const jaw=joint(head,'Jaw',0,-.31,.32);
  block(jaw,0,-.072,.261,.196,.179,.25,bone,-.35);
  shape(head,0,-.21,.6,.25,.26,[[-.33,0,0,.18],[-.12,.8,.83,.04],[0,1],[.22,.53,.7,-.08],[.26,0]],bone,7);
  for(const s of [-1,1]){
    block(head,s*.38,-.15,.36,.14,.27,.25,hide,.35,.3*s,-.45*s);
    block(head,s*.26,-.03,.596,.2,.1,.1,0x1a1015,.08,s*.3,s*.32);
    shape(head,s*.26,-.025,.705,.068,.032,[[-.056,0],[0,1],[.062,0]],0xffae24,6,0,s*.32,s*.33,true);
    block(head,s*.265,.087,.52,.345,.117,.22,0x554247,.22,s*.28,.39*s);
    block(head,s*.115,-.18,.814,.031,.015,.02,iron,0,s*.36,s*.3);
    scale(head,s*.33,.3,.39,.34,.56,.42,-s*.24);
    gem(head,s*.28,.32,.52,.125,.63,-.56,-s*.16);
  }
  scale(head,0,.28,.52,.27,.56,.46,0);
  gem(head,0,.32,.61,.201,1.05,-.48,0);
  // Bridge the mantle to the haunches with overlapping clay plates.
  for(let i=0;i<4;i++)block(body,0,-.44,.65-.42*i,.92-i*.034,.46,.48,0x67504a,.22);
  const legs=[];
  for(const front of [true,false])for(const s of [-1,1]){
    const z=front?.83:-.94,x=s*(front?.89:.69);
    const arm=joint(root,front?'Shoulder':'Hip',x,1.77,z);
    const elbow=joint(arm,'Elbow',0,-.74,0);
    const shin=joint(elbow,'Wrist');
    const foot=joint(elbow,'Digits',0,-.76,0);
    legs.push({arm,elbow,shin,foot,front,s,x,z});
    const f=front?1:.8;
    block(arm,0,-.23,0,.47*f,.69,.51,iron,-.04,0,s*.12);
    block(arm,s*.19,.03,.02,.38*f,.49,.48,hide,-.16,0,s*-.17);
    for(let i=0;i<3;i++)block(arm,(i-1)*.2*f,.11,.38,.153*f,.32,.16,i===1?0x785e5c:hide,-.45,0,s*-.23);
    block(shin,0,-.19,0,.33*f,.53,.35,soot);
    for(let i=0;i<3;i++)block(shin,0,.17-i*.18,0,(.43+.027*i)*f,.31,.466+i*.01,bone,.04,0,s*.14);
    shape(shin,0,-.32,0,.485*f,.48,[[-.135,0],[-.12,.88],[-.071,1,1,0,gold],[.04,1,1,0,0x614137],[.089,.98,.98,0,gold],[.1,0]],iron,9);
    for(let i=0;i<5;i++){const a=i*1.257;block(shin,.18*f*Math.sin(a),-.53,.19*Math.cos(a),.2*f,.31,.19,i%2?iron:hide);}
    block(foot,0,-.014,.035,.42*f,.25,.41,iron);
    for(let i=0;i<4;i++){
      const a=i-1.5;
      shape(foot,a*.21*f,0,.32-.06*a*a,.138*f,.266,[[-.27,0],[-.27,.9,.96,0,soot],[-.23,1],[-.04,.92,.85,-.035],[.107,.69,.52,-.13],[.14,0,0,-.16]],i%2?hide:0x795c57,7,0,a*.13);
    }
  }
  const tags=[];
  for(const s of [-1,1]){
    const tag=joint(body,'Clan pennant',s*1.1,.05,-.52);tags.push(tag);
    const loop=new T.Mesh(new T.TorusGeometry(.135,.026,6,16),new T.MeshStandardMaterial({color:gold,metalness:.62,roughness:.45}));loop.rotation.y=Math.PI/2;tag.add(loop);
    block(tag,0,-.54,0,.029,.46,.202,0x9d3535);
    for(let i=-1;i<=1;i++)block(tag,0,-.91,.102*i,.023,.19-.05*i,.058,0x8e3331);
    for(const l of [-1,1])block(tag,.03*s,-.43,.063*l,.015,.111,.029,0xf8c892,l*.31);
    block(tag,.035*s,-.44,0,.014,.19,.016,0xfed69d);
  }
  // Bake the crystal clusters into the moving head and shell.
  for(const [k,parts] of bank)if(k.name==='Crystal'){
    k.updateMatrix();
    const pos=new T.Vector3();
    parts.forEach((a,i)=>{
      const dest=bank.get(k.parent)[i];
      for(let j=0;j<a.length;j+=8){
        pos.fromArray(a,j).applyMatrix4(k.matrix);
        dest.push(pos.x,pos.y,pos.z,...a.slice(j+3,j+8));
      }
    });
    k.removeFromParent();bank.delete(k);
  }
  for(const [parent,lists] of bank)lists.forEach((a,i)=>{
    if(!a.length)return;
    const geo=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(a),8);
    for(const [name,size,off] of [['position',3,0],['color',3,3],['uv',2,6]])geo.setAttribute(name,new T.InterleavedBufferAttribute(data,size,off));
    geo.computeVertexNormals();const mesh=new T.Mesh(geo,i?fire:rock);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  });
  root.scale.setScalar(1.36);
  function animate(p){
    const {id,wind:w,hit:h,down:d,hurt,move}=p,t=p.still?0:p.t;
    const sweep=id==='mini_sweep',dash=id==='mini_charge',call=id==='mini_brood',slam=!sweep&&!dash&&!call;
    const turn=sweep?-.73*w+.97*h:0,lift=slam?.66*w:0;
    const drop=.63*d+.32*h*(slam?1:.34)+.11*hurt+.11*w*(dash?1:0);
    body.position.set(0,1.79+.37*lift-drop+.022*Math.sin(t*2.4),.27*h-.22*w);
    body.rotation.set(-lift*.47+.12*h+.07*hurt+(dash?.23*(w+h):call?-.21*h:0),turn,.04*Math.sin(t*5)*move);
    head.rotation.set(.09*Math.sin(t*1.9)-.25*w+.32*h+.33*d-(call?.58*h:0),turn*.35,0);
    jaw.rotation.x=-.13+.38*w+.68*h;
    for(const tag of tags)tag.rotation.x=.12*Math.sin(3*t)+.48*move+.4*h;
    for(const {arm,elbow,shin,foot,front,s,x,z} of legs){
      const step=Math.sin(t*7+s*(front?1:-1)*Math.PI*.5)*move*(1-d);
      const up=front?lift:0;
      const start=1.77-drop*(front?1:.53)+up*.45;
      const dy=start-.27-up*1.52-.19*Math.max(step,0);
      const dz=(front?.23:-.19)+step*.33+up*.72+.18*h;
      const ang=Math.atan2(-dz,dy),bend=(front?1:-1)*(.19+drop*.76+up*.66);
      const len=Math.hypot(dy,dz)*.5/Math.cos(bend);
      arm.position.set(x+s*.16*drop,start,z-s*turn*.48);
      arm.rotation.x=ang+bend;elbow.position.y=-len;elbow.rotation.x=-2*bend;
      // Contract the gauntlet when bracing without compressing the foot.
      shin.scale.y=Math.min(1,len/.81);
      foot.position.y=-len;foot.rotation.x=-ang+bend+up*.85;
    }
  }
  return {root,animate};
}
