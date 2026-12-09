// Build first-cinematic architecture in 3D. Tall features are either off-route
// or overhead. The models stay below the art styles' local mobile triangle budget.
import * as T from '../../vendor/three/three.module.min.js';
const colorOf=(p,f)=>p??f;
export function mountArchitecturalAccents(id,manifest,texture){
 const definitions=manifest.accents;
 if(!definitions?.length)return null;
 const group=new T.Group(),geometry=[];
 group.name='Camera-frame trim / '+id;
 const trim=new T.MeshStandardMaterial({color:colorOf(manifest.accentsStyle?.trim,'#7f8b92'),map:texture,metalness:.37,roughness:.70});
 const glimmer=new T.MeshStandardMaterial({color:colorOf(manifest.accentsStyle?.inlay,'#d7e6f0'),emissive:colorOf(manifest.accentsStyle?.inlay,'#d7e6f0'),emissiveIntensity:.35,metalness:.08,roughness:.54});
 const glass=new T.MeshPhysicalMaterial({color:colorOf(manifest.accentsStyle?.glass,'#6fa8ac'),transparent:true,opacity:.58,roughness:.41,metalness:.15,clearcoat:.76,side:T.DoubleSide});
 function add(frame,z,x,y,length,height,depth,mat){
  if(!(height>0&&depth>0&&length>0))throw Error('Invalid architectural accent');
  const g=new T.BoxGeometry(length,height,depth);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length*.31,uv.getY(i)*height*.48);
  geometry.push(g);
  const m=new T.Mesh(g,mat);m.position.set(x,y,z);
  if(mat===trim)m.receiveShadow=true;
  frame.add(m);
 }
 for(const a of definitions){
  if(![a.x,a.z,a.y,a.span,a.depth].every(Number.isFinite)||a.span>16||a.span<1||a.y<2.65)throw Error('Bad overhead span specification');
  const g=new T.Group();g.position.set(a.x,a.y,a.z);g.rotation.y=a.rotation??0;
  g.name='High-clearance transverse lintel';group.add(g);
  const n=a.keys??4,W=a.span,D=a.depth,R=a.style==='frames';
  add(g,0,0,0,W,.13,D,trim);
  add(g,-D*.55,0,-.09,W*1.017,.072,.11,glimmer);
  add(g,D*.48,0,-.07,W,.09,.19,trim);
  if(R){
   add(g,D*.19,0,.34,W*.87,.45,.10,glass);
   add(g,D*.19,0,.595,W*.89,.075,.13,trim);
   for(let i=0;i<=n;i++)add(g,D*.19,(i/n-.5)*W*.88,.34,.06,.47,.16,trim);
  }else{
   for(let i=1;i<n;i++)add(g,-D*.02,(i/n-.5)*W,.15,.12,.28,D*1.04,trim);
  }
 }
 return {group,dispose(){group.removeFromParent();for(const g of geometry)g.dispose();for(const m of [trim,glimmer,glass])m.dispose();}};
}
