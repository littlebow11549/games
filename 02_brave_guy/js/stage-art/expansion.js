// Optional annexes. Local coordinates stay on the same grid and preserve the original world origin.
export const wings={
 '1-0':['窗邊閱讀室','星光曬衣台'],'1-1':['水渠旁溫室','植物標本庭','教學樓外廊'],'1-2':['球具室外庭','看台後廊','球隊練習角'],'1-3':['司令台器材棚','旗桿副庭','值勤小院'],'1-4':['校門警衛庭','等候廊'],
 '2-1':['苔岩水庭','樹根小徑','蘑菇林空地'],'2-2':['燈火市集','木棚巷'],
 '3-0':['夜班休息室','檔案外廊'],'3-1':['接待展廳','訪客休息區','打卡機外廊'],'3-2':['協作茶水區','辦公隔間支路','園景外廊'],'3-3':['視訊準備室','側翼小會議區'],'3-4':['輪班休息區','客服耳機展示廊'],'3-5':['空中休息區','主管藏書廊'],'3-6':['金庫外廊','會計檔案庫','帳本清點室'],'3-7':['專案展區','文件接力站','跨部門走廊'],'4-1':['夢晶藏室','記憶長廊'],
};
export function expandStage(id,meta,spec){
 const names=wings[id];if(!names)return {meta,spec};
 const {rows,cell,unitsPerPx,stretch}=meta,n=rows.length,[ox,oz]=spec.origin;
 const pad=22, size=n+pad*2, oldFloor=new Set;
 for(let z=0;z<n;z++)for(let x=0;x<n;x++)if(rows[z][x]!=='#')oldFloor.add(x+','+z);
 const range=[...oldFloor].map(k=>k.split(',').map(Number)),minX=Math.min(...range.map(p=>p[0])),maxX=Math.max(...range.map(p=>p[0]));
 const minZ=Math.min(...range.map(p=>p[1])),maxZ=Math.max(...range.map(p=>p[1]));
 const grid=Array.from({length:size},(_,z)=>Array.from({length:size},(_,x)=>rows[z-pad]?.[x-pad]??'#'));
 const extra=new Set, ann=[], cuts=[], local=(x,z)=>[x-ox,z-oz], key=(x,z)=>x+','+z;
 const f=(x,z)=>oldFloor.has(key(x,z)), e=(x,z)=>extra.has(key(x,z));
 const floor=spec.floor.slice(), faces=[];
 const add=(x,z)=>{const k=key(x,z);if(f(x,z)||extra.has(k))return;extra.add(k);grid[z+pad][x+pad]='.';floor.push(local(x,z));};
 const rect=(ax,bx,az,bz)=>{for(let z=az;z<=bz;z++)for(let x=ax;x<=bx;x++)add(x,z);};
 const gatesZ=meta.gates.filter(g=>g.axis==='z').map(g=>g.at*unitsPerPx*stretch/cell-.5);
 const portals=[];
 for(let z=minZ;z<=maxZ;z++)for(const dir of [1,-1]){
   if(gatesZ.some(g=>Math.abs(g-z)<3.2))continue;
   const ar=[z-1,z,z+1].map(r=>{const v=range.filter(p=>p[1]===r).map(p=>p[0]);return v.length?(dir>0?Math.max(...v):Math.min(...v)):null;});
   if(ar.includes(null)||Math.max(...ar)-Math.min(...ar)>2)continue;
   const start=dir>0?Math.min(...ar):Math.max(...ar);
   if(![z-1,z,z+1].every(r=>f(start,r)&&f(start-dir,r)))continue;
   const end=dir>0?maxX+3:minX-3;
   const score=Math.abs(end-start)*2+Math.abs(ar[0]-ar[1])+Math.abs(ar[2]-ar[1]);
   if(id==='1-2'&&z>51&&z<63)continue;
   portals.push({z,dir,start,end,score});
 }
 const used=[];
 for(let i=0;i<names.length;i++){
   const desired=i===0?maxZ-6:i===1?minZ+5:(maxZ+minZ)/2;
   const options=portals.filter(p=>used.every(w=>w.dir!==p.dir||Math.abs(w.z-p.z)>=15));
   options.sort((a,b)=>(a.score+Math.abs(a.z-desired)*.55+(a.dir===(i%2?-1:1)?0:5))-(b.score+Math.abs(b.z-desired)*.55+(b.dir===(i%2?-1:1)?0:5)));
   const p=options[0];if(!p)throw Error(id+' missing annex portal '+i);
   used.push(p);const {z,dir,start,end}=p;
   const xAt=k=>end+dir*k;
   const strip=(a,b,c,d)=>rect(Math.min(xAt(a),xAt(b)),Math.max(xAt(a),xAt(b)),c,d);
   rect(Math.min(start,end),Math.max(start,end),z-1,z+1);
   // A choice of lanes around an island, a reconnection on the far side, and a small lookout.
   const reach=8+(i%2), width=5+(i%2), tail=(i%2?1:-1);
   strip(0,reach,z-width,z+width);
   for(let zz=z-1;zz<=z+1;zz++)for(let k=3;k<=reach-2;k++){
     const xx=xAt(k); grid[zz+pad][xx+pad]='#';extra.delete(key(xx,zz));
   }
   strip(reach+1,reach+3,z+tail*3-1,z+tail*3+1);
   const [a,c]=local(start,z),[b]=local(end,z);
   cuts.push({x0:Math.min(a,b)-.05,x1:Math.max(a,b)+.38,z0:c-1.30,z1:c+1.30});
   const [px,pz]=local(xAt(reach+2),z+tail*3);
   ann.push({name:names[i],x:px,z:pz,dir,walk:local(xAt(1),z),anchor:local(xAt((reach+1)/2),z),p,reach,width,tail});
 }
 const playableFloor=floor.filter(([x,z])=>f(x+ox,z+oz)||e(x+ox,z+oz));
 const mat=(material,corners,motion='')=>{faces.push([material,motion,corners,[[0,0],[1,0],[1,1],[0,1]]]);};
 function box(k,x,z,w,d,h,y=0,motion=''){
   const a=x-w/2,b=x+w/2,c=z-d/2,j=z+d/2, t=y+h;
   const A=[a,y,c],B=[b,y,c],C=[b,y,j],D=[a,y,j],U=[a,t,c],V=[b,t,c],W=[b,t,j],Q=[a,t,j];
   mat(k,[U,V,W,Q],motion);mat(k,[A,B,V,U],motion);mat(k,[B,C,W,V],motion);mat(k,[C,D,Q,W],motion);mat(k,[D,A,U,Q],motion);
 }
 function crown(k,x,z,r,y,h,motion=''){
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
     mat(k,[[x+r*.58*Math.cos(a),y,z+r*.58*Math.sin(a)],[x+r*.58*Math.cos(b),y,z+r*.58*Math.sin(b)],[x+r*Math.cos(b),y+h*.36,z+r*Math.sin(b)],[x+r*Math.cos(a),y+h*.36,z+r*Math.sin(a)]],motion);
     mat(k,[[x+r*Math.cos(a),y+h*.36,z+r*Math.sin(a)],[x+r*Math.cos(b),y+h*.36,z+r*Math.sin(b)],[x+r*.49*Math.cos(b),y+h,z+r*.49*Math.sin(b)],[x+r*.49*Math.cos(a),y+h,z+r*.49*Math.sin(a)]],motion);
     mat(k,[[x+r*.49*Math.cos(a),y+h,z+r*.49*Math.sin(a)],[x+r*.49*Math.cos(b),y+h,z+r*.49*Math.sin(b)],[x,y+h*1.03,z],[x,y+h*1.03,z]],motion);
   }
 }
 function pitchedRoof(k,x,z,span,depth,eave,rise){
   const l=x-span/2,r=x+span/2,top=eave+rise;
   for(const side of [-1,1]){
     const edge=z+side*depth/2;
     mat(k,[[l,eave,edge],[r,eave,edge],[r,top,z],[l,top,z]]);
   }
 }
 function schoolWing(i,x,z){
   if(i===0){
     // Greenhouse panes and raised timber beds. Leave the near side open to the camera.
     for(const end of [-1,1]){
       box('wood',x+end*.87,z,1.28,.66,.30,.31);
       for(const dx of [-.31,.31])crown('leaf',x+end*.87+dx,z,.29,.61,.40,'wind');
     }
     pitchedRoof('glass',x,z,3.32,1.84,1.33,.47);
     for(const dx of [-1.60,0,1.60]){
       for(const dz of [-.85,.85])box('trim',x+dx,z+dz,.10,.10,1.04,.31);
       pitchedRoof('trim',x+dx,z,.12,1.87,1.35,.47);
     }
     box('trim',x,z,3.38,.10,.07,1.79);
   }else if(i===1){
     for(const [dx,r,h] of [[-1.32,.47,.62],[0,.64,.84],[1.32,.42,.50]]){
       box('wood',x+dx,z,1.12,1.05,.25,.31);
       crown('leaf',x+dx,z,r,.56,h,'wind');
       box('wood',x+dx,z+.66,.08,.08,.32,.31);
       box('white',x+dx,z+.67,.36,.06,.20,.63);
     }
   }else{
     // Long, flat classroom arcade with a visible window band and square columns.
     box('wall',x,z-.68,3.65,.36,2.22,.31);
     for(const dx of [-1.2,0,1.2]){
       box('white',x+dx,z-.47,1.05,.11,.74,1.69);
       box('glass',x+dx,z-.39,.90,.08,.58,1.77);
       box('white',x+dx,z-.33,.07,.05,.58,1.77);
       box('white',x+dx,z+.71,.17,.20,1.09,.31);
     }
     box('white',x,z-.67,3.80,.48,.12,2.53);
     box('trim',x,z+.20,3.82,1.38,.11,1.40);
     box('white',x,z+.87,3.82,.09,.09,1.39);
   }
 }
 function forestWing(i,x,z,len){
   if(i===0){
     box('water',x,z,len-.28,2.38,.017,.33,'water');
     for(const side of [-1,1])for(let j=0;j<3;j++){
       crown('leaf',x+side*(len*.4-j*.15),z+(j-1)*.7,.28,.34,.36,'wind');
     }
     crown('stone',x,z,.80,.32,.74);crown('stone',x+.5,z+.48,.40,.32,.43);
   }else if(i===1){
     crown('wood',x,z,.72,.32,1.48);
     for(const [dx,dz] of [[-1.85,.63],[-1.45,-.70],[1.77,.65],[1.33,-.75]]){
       const base=[x,.91,z],tip=[x+dx,.34,z+dz];
       for(const side of [-1,1])mat('wood',[base,[x,.34,z+side*.49],[tip[0],.33,tip[2]+side*.10],tip]);
     }
     crown('leaf',x-.36,z-.17,.54,1.49,.53,'wind');
   }else{
     for(const [dx,dz,r] of [[-1.09,.14,.55],[-.31,-.51,.37],[.28,.45,.29],[1.03,-.12,.62]]){
       box('white',x+dx,z+dz,r*.47,r*.47,r*.99,.31);
       crown('cap',x+dx,z+dz,r,.31+r*.88,r*.61);
       const capTop=.31+r*1.51;
       for(const [sx,sz] of [[-.23,.14],[.18,-.17]]){
         crown('white',x+dx+r*sx,z+dz+r*sz,r*.15,capTop,r*.04);
       }
     }
   }
 }
 function courtWing(i,x,z){
   if(i===0){
     for(const dz of [-.45,.45]){
       for(const dx of [-1.3,1.3])box('metal',x+dx,z+dz,.10,.10,.81,.31);
       for(const h of [.53,.87])box('metal',x,z+dz,2.73,.10,.08,h);
     }
     box('wood',x,z,2.65,.90,.13,.44);
     for(const dx of [-.80,0,.80])crown('ball',x+dx,z,.37,.57,.62);
   }else if(i===1){
     for(const side of [-1,1])for(let j=0;j<3;j++)
       box(j===2?'accent':'wood',x+side*.79,z-.63+j*.52,1.23,.30,.28+j*.14,.31);
   }else{
     box('stone',x,z-.52,1.02,.66,.17,.31);
     box('metal',x,z-.52,.15,.16,1.53,.48);
     box('dark',x,z-.28,1.64,.14,1.04,1.49);
     box('white',x,z-.18,1.52,.07,.92,1.55);
     for(const dx of [-.31,.31])box('ball',x+dx,z-.12,.055,.065,.38,1.73);
     for(const h of [1.72,2.08])box('ball',x,z-.12,.67,.065,.055,h);
     const rim=(angle,radius,y)=>[x+radius*Math.cos(angle),y,z+.34+radius*Math.sin(angle)];
     for(let j=0;j<12;j++){
       const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
       mat('ball',[rim(a,.43,1.73),rim(b,.43,1.73),rim(b,.33,1.73),rim(a,.33,1.73)]);
       if(j%2===0)mat('white',[rim(a,.37,1.72),rim(a+.11,.37,1.72),rim(a+.36,.22,1.33),rim(a+.23,.22,1.33)]);
     }
   }
 }
 const outdoor=['school','court','gate','duty','forest','night','village'].includes(spec.theme)||id==='2-2';
 const forest=id==='2-1', village=id==='2-2', crystal=id==='4-1';
 // Draw permanent edges short enough to preserve sightlines from the game camera.
 for(const k of extra){
   const [x,z]=k.split(',').map(Number),[a,b]=local(x,z);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(f(x+dx,z+dz)||e(x+dx,z+dz))continue;
     box(outdoor?'stone':'wall',a+dx*.49,b+dz*.49,dx?.16:1.03,dz?.16:1.03,outdoor?.28:.43);
     box('trim',a+dx*.49,b+dz*.49,dx?.20:1.04,dz?.20:1.04,.065,outdoor?.28:.43);
   }
 }
 for(const [i,w] of ann.entries()){
   const [cx,cz]=w.anchor;
   const len=w.reach-4;
   box(outdoor?'stone':'wall',cx,cz,len,2.72,.21);
   const islandTop=forest&&i>0?'ground':outdoor?'stone':'wood';
   box(islandTop,cx,cz,len-.17,2.53,.10,.21);
   if(id==='1-1'){
     schoolWing(i,cx,cz);
   }else if(id==='1-2'){
     courtWing(i,cx,cz);
   }else if(forest){
     forestWing(i,cx,cz,len);
   }else if(village){
     if(i===0)for(const side of [-1,1]){
       box('wood',cx+side*.88,cz,1.40,1.20,.45,.31);
       pitchedRoof('accent',cx+side*.88,cz,1.58,1.46,1.39,.32);
       for(const z of [-.57,.57])box('wood',cx+side*.88,cz+z,.105,.10,.60,.76);
       box('light',cx+side*.88,cz+.44,.26,.28,.24,.79);
     }else{
       for(const dx of [-1.72,0,1.72])for(const dz of [-.80,.80])
         box('wood',cx+dx,cz+dz,.17,.17,1.30,.31);
       pitchedRoof('roof',cx,cz,3.88,1.94,1.61,.47);
       for(const dx of [-1.03,-.46,.11])
         box('wood',cx+dx,cz,.51,.70,.46,.31);
       box('wood',cx-.73,cz,.51,.70,.45,.77);
     }
   }else if(outdoor){
     for(const side of [-1,1]){
       box('wood',cx+side*.87,cz,.19,.18,.53,.31);crown('leaf',cx+side*.87,cz,.68,.56,.61,'wind');
     }
   }else if(crystal){
     for(const j of [-1,0,1])crown('crystal',cx+j*.84,cz+j*.45,.46,.32,.75+(j===0?.54:0));
   }else{
     for(const side of [-1,1]){
       box('wood',cx+side*.80,cz,1.39,.78,.60,.31);
       box(id==='3-6'?'metal':id==='3-4'?'glass':'accent',cx+side*.80,cz,1.47,.88,.075,.91);
       for(let j=0;j<4;j++)box(j%2?'trim':'white',cx+side*.80-.45+j*.27,cz,.13,.27,id==='1-0'?.41:.19,.99);
     }
     if(id==='1-0')box('rug',cx,cz,len-.08,1.58,.018,.314);
   }
   const [lx,lz]=w.walk;
   for(const dz of [-1.37,1.37]){box('stone',lx,lz+dz,.27,.31,.12);box('wood',lx,lz+dz,.12,.14,.79,.12);box('metal',lx,lz+dz,.26,.22,.065,.90);box('light',lx,lz+dz,.19,.17,.18,.966);}
   // A contrasting landmark at the end, but only on the rim, clear of the turning circle.
   box(outdoor?'stone':'trim',w.x+w.dir*.47,w.z,.25,1.45,.44);
 }
 // Keep all original props/architecture unless they would physically block a new doorway.
 const original=spec.faces.filter(([,motion,verts])=>{
   if(motion==='water')return true;
   const xs=verts.map(v=>v[0]),ys=verts.map(v=>v[1]),zs=verts.map(v=>v[2]);
   const xn=Math.min(...xs),xx=Math.max(...xs),zn=Math.min(...zs),zx=Math.max(...zs);
   if(Math.max(...ys)<.10||Math.min(...ys)>2.2||xx-xn>3.7||zx-zn>3.7)return true;
   return !cuts.some(c=>xx>c.x0&&xn<c.x1&&zx>c.z0&&zn<c.z1);
 });
 const delta=pad*cell/unitsPerPx;
 const rooms=Object.fromEntries(Object.entries(meta.rooms??{}).map(([k,[a,b,c,d]])=>[k,[a+delta,b+delta/stretch,c+delta,d+delta/stretch]]));
 const gates=meta.gates.map(g=>{const along=g.axis==='z'?delta/stretch:delta,across=g.axis==='z'?delta:delta/stretch;return {...g,at:g.at+along,from:g.from+across,to:g.to+across};});
 return {
  meta:{...meta,rows:grid.map(r=>r.join('')),rooms,gates},
  spec:{...spec,paint:id==='1-2'?{...spec.paint,ball:{c:'#bc673c'}}:forest?{...spec.paint,cap:{c:'#ce7857',emit:.14}}:spec.paint,origin:[ox+pad,oz+pad],floor:playableFloor,faces:[...original,...faces]},
  report:{before:oldFloor.size,after:oldFloor.size+extra.size,cut:spec.faces.length-original.length,wings:ann.map(({name,x,z,walk,p,reach,width})=>({name,x,z,walk,p,reach,width})),pad}
 };
}
