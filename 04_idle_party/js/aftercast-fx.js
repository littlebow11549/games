const ACT = {
  nilo: {id:"primary", w:256, h:256, x:128, y:128, ms:[75,85,105,125], width:91},
  bear: {id:'primary', w:256, h:160, x:128, y:104, ms:[50,65,85,110,145], width:100},
  pot: {id:'primary', w:256, h:160, x:128, y:107, ms:[65,95,105], held:3, width:60},
  flag: {id:'primary', w:96, h:96, x:34, y:78, ms:[65,75,85,80], held:4, width:38},
  medic: {id:'secondary', w:256, h:176, x:128, y:115, ms:[75,110,115,125,110], width:61},
};

export function createAftercastFX() {
  const art=new Map(), live=new Map();
  function load(party) {
    for(const {id} of party) if(Object.hasOwn(ACT,id)&&!art.has(id)){
      const image=new Image(); art.set(id,image);
      image.src=new URL('../assets/runtime/pic/starter-fx/'+id+'.png',import.meta.url).href;
    }
  }
  function accept(actor,event,party,now,bodyReady=false) {
    if (!actor || !Object.hasOwn(ACT,actor.id)) return false;
    const id=actor.id, s=ACT[id], img=art.get(id);
    if(event.type!=='cast'||event.skillId!==s.id||!img?.complete||
       img.naturalWidth!==s.w*(s.held===undefined?s.ms.length:5)||img.naturalHeight!==s.h)return false;
    const ally=id==='medic'?party.find(m=>m.slot===event.targetSlot&&m.hp>0):null;
    if(id==='medic'&&!ally)return false;
    live.set(id,{t:now+(id==='bear'&&bodyReady ? .35:0), allyId:ally?.id, target:ally?.slot, interrupted:id==='nilo'&&event.niloInterrupted===true});
    return true;
  }
  function advance(state,now) {
    for(const [id,e] of live) {
      const age=now-e.t;
      const end=id==='pot'?3:id==='flag'?4:id==='nilo'&&!e.interrupted ? .17:ACT[id].ms.reduce((a,b)=>a+b,0)/1000;
      if(age>=end||(id==='pot'&&!(state.shield>0))||(id==='flag'&&!(state.mark>0)))
        live.delete(id);
    }
  }
  function draw(c,state,now,pos,ep,w,h,pass) {
    const living=state.party.filter(m=>m.hp>0);
    function stamp(id,e,x,y,width) {
      if(now<e.t||!Number.isFinite(x)||!Number.isFinite(y))return;
      const s=ACT[id], scale=width/s.w;
      let age=Math.max(0,(now-e.t)*1000), frame=0;
      for(const dur of s.ms){if(age<dur)break;age-=dur;frame++;}
      if(frame===s.ms.length){if(s.held===undefined)return;frame=s.held;}
      if(id==='nilo'&&!e.interrupted)frame=now-e.t<.082?1:3;
      const left=Math.max(0,Math.min(w-width,x-s.x*scale));
      const height=s.h*scale;
      const top=Math.max(0,Math.min(h-height,y-s.y*scale));
      c.drawImage(art.get(id),s.w*frame,0,s.w,s.h,left,top,width,height);
    }
    for(const [id,e] of live) {
      const spec=ACT[id];
      if(pass==='upper'&&id==='pot'){
        for(const m of living) if(m.row==='front'&&pos[m.slot])
          stamp(id,e,pos[m.slot][0],pos[m.slot][1]+6,spec.width);
      }else if(pass==='ground'&&id==='bear'&&state.enemy?.hp>0){
        stamp(id,e,ep[0],ep[1]+4,spec.width);
      }else if(pass==='upper'&&id==='flag'&&state.enemy?.hp>0){
        const scale=ep[2]*(state.enemy.elite?.086:.066);
        stamp(id,e,ep[0]+Math.max(19,scale*13),ep[1]-Math.max(16,scale*24),spec.width);
      }else if(pass==='upper'&&id==='nilo'&&state.enemy?.hp>0){
        const x=ep[0], y=ep[1]-ep[2]*(state.enemy.elite?1.31:1.02);
        stamp(id,e,x,y,e.interrupted?spec.width:42);
      }else if(pass==='upper'&&id==='medic'){
        const ally=living.find(m=>m.id===e.allyId&&m.slot===e.target), p=ally&&pos[e.target];
        if(p)stamp(id,e,p[0],p[1]-Math.max(9,p[2]*.68),spec.width);
      }
    }
  }
  return {load,accept,advance,draw,clear:()=>live.clear()};
}
