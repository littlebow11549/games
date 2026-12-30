// Local coordinates for both OSM replacement and the elevated approach
// lanes. A bridge owns its deck only. Roads and buildings underneath stay.
const {abs,sin,cos,min,max}=Math;
function box(site){
  const [w,d,a]=site.footprint;
  return {...site,c:cos(a),s:sin(a),u:w*.5,v:d*.5,r:Math.hypot(w,d)*.5};
}
const zhongxiao={key:'tamsui',x:-2493,z:-910,footprint:[976,36,-.548],deck:23.5,kind:'bridge'};
export function parcels(id,sites,paving=[]){
  const buildings=[],bridges=[],stats={replaced:0,removedDecks:0,approaches:0};
  if(id==='taipei')bridges.push(box(zhongxiao));
  for(const site of sites){
    if(site.kind==='bridge')bridges.push(box(site));
    else if(!['road','water','walk','sign'].includes(site.kind))buildings.push(box(site));
  }
  const clear=[...buildings,...paving.map(box),...sites.filter(s=>s.kind==='walk'||s.kind==='sign').map(box)];
  function paved(x,z,pad){
    for(let i=0;i<clear.length;i++){
      const b=clear[i],dx=x-b.x,dz=z-b.z;
      if(abs(dx)<=b.r+pad&&abs(dz)<=b.r+pad&&
        abs(dx*b.c-dz*b.s)<b.u+pad&&abs(dx*b.s+dz*b.c)<b.v+pad)return true;
    }
    return false;
  }
  function replaces(x,z,w,d,a,h){
    for(let i=0;i<buildings.length;i++){
      const b=buildings[i],dx=x-b.x,dz=z-b.z;
      if(abs(dx)>b.r+w+d||abs(dz)>b.r+w+d)continue;
      const u=abs(dx*b.c-dz*b.s),v=abs(dx*b.s+dz*b.c);
      if(u>b.u+.8||v>b.v+.8){
        // The same building may have an off-centre podium or multiple roof
        // parts. Require a substantial overlap, never clear a whole block.
        const q=a+b.footprint[2],c=abs(cos(q)),s=abs(sin(q));
        const hw=(c*w+s*d)*.5,hd=(s*w+c*d)*.5;
        if(u>b.u+.43*hw||v>b.v+.43*hd)continue;
        if(abs(dx*cos(a)+dz*sin(a))>w*.5+b.u*c*.43+b.v*s*.43||
           abs(dz*cos(a)-dx*sin(a))>d*.5+b.v*c*.43+b.u*s*.43)continue;
        // Avoid eating through a much taller neighbour next to a low pavilion.
        if(h>b.height+32)continue;
      }
      stats.replaced++;return true;
    }
    return false;
  }
  function span(x,z,c,s,width){
    for(let i=0;i<bridges.length;i++){
      const b=bridges[i],dx=x-b.x,dz=z-b.z;
      if(abs(dx)>b.u+640||abs(dz)>b.u+640)continue;
      const length=abs(dx*b.c-dz*b.s)-b.u;
      const side=abs(dx*b.s+dz*b.c);
      if(b.key==='tamsui'){
        if(length<57&&side<45)return b;
        continue;
      }
      if(side>b.v+max(3,width*.31)||abs(c*b.c-s*b.s)<.75)continue;
      if(length<=0)return b;
    }
    return null;
  }
  function grade(x,z,c,s,width,top){
    for(const b of bridges){
      if(b.key==='tamsui')continue;
      const dx=x-b.x,dz=z-b.z;
      const length=abs(dx*b.c-dz*b.s)-b.u;
      const side=abs(dx*b.s+dz*b.c);
      const range=b.deck>55?600:b.deck>20?450:64;
      if(length>range||length< -42||side>b.v+max(3,width*.36)+max(0,length)*.145||abs(c*b.c-s*b.s)<.79)continue;
      const t=min(1,max(0,(length-8)/range));
      return b.deck+(top-b.deck)*t*t*(3-2*t);
    }
    return top;
  }
  function shadow(horizon,field){
    for(const b of buildings){
      if(b.kind==='pier')continue;
      const base=max(0,field.heightAt(b.x,b.z));
      horizon.footprint(b.x,b.z,b.u*2,b.v*2,b.c,-b.s,base+min(b.height,58));
      if(b.height>58)horizon.footprint(b.x,b.z,b.u*1.3,b.v*1.3,b.c,-b.s,base+b.height);
    }
  }
  return {paved,replaces,span,grade,shadow,stats};
}
