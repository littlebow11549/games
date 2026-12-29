// Third-person camera for the rebuilt stages. Headings use the game's yaw: forward = (sin h, cos h).
const {PI,sin,cos,abs,max,min,hypot,exp,atan2}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const wrapAngle=a=>atan2(sin(a),cos(a));

// Screen stick (x right, y down) to world x/z, so "up" always walks away from the camera.
export function stickToWorld(mv,heading){
  const s=sin(heading),c=cos(heading);
  return {...mv,x:-c*mv.x-s*mv.y,y:s*mv.x-c*mv.y};
}
// How fast the view swings round for a held stick. Pulling back never spins it.
export function followRate(mv,busy){
  if(!mv.len)return 0;
  const a=atan2(mv.x,-mv.y),back=1-smooth(abs(a),1.75,2.45);
  return -sin(a)*mv.len*back*(busy?.55:1.55);
}
export function framing(aspect){
  // Narrow screens stand further back: the melee reach has to fit the width.
  const k=clamp((aspect-.5)/1.2,0,1);
  return {back:9.6-2.5*k,up:4.7-1.35*k,ahead:3.6,look:1.25,fov:63-13*k};
}
const inside=([x0,z0,x1,z1,top],x,y,z,r)=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r&&y<top+r;
// Largest fraction of the arm that stays out of every solid volume.
export function clearArm(blocks,from,to,r=.45){
  const n=24;
  for(let i=1;i<=n;i++){
    const t=i/n,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t,z=from.z+(to.z-from.z)*t;
    if(blocks.some(b=>inside(b,x,y,z,r)))return max(.08,(i-1)/n);
  }
  return 1;
}

export function createFollowCamera({blocks=[],cloister=null,bounds=[-37,-62,37,48.4],lid=null},heading=PI){
  let yaw=heading,arm=1,drag=0,roof=0,wide=0,lift=0;
  const at={x:0,y:0,z:0},focus={x:0,z:0};let ready=false;
  const under=(x,z)=>{
    if(!cloister)return 0;const [x0,z0,x1,z1]=cloister;
    return min(smooth(x,x0-1.6,x0+.2),1-smooth(x,x1-.2,x1+1.6),smooth(z,z0-1.6,z0+.2),1-smooth(z,z1-.2,z1+1.6));
  };
  return {
    get heading(){return yaw;},
    reset(hero,h=heading){yaw=h;arm=1;drag=0;roof=0;wide=0;lift=0;focus.x=hero.x;focus.z=hero.z;ready=true;},
    // Manual look: pixels dragged across the scene.
    look(dx,width){drag+=-dx/max(320,width)*3.4;},
    update(dt,{hero,mv,busy=false,crowd=0,target=null,tall=0,aspect=1,zoom=1,fixed=false}){
      if(!ready)this.reset(hero);
      const ease=k=>1-exp(-k*dt);
      if(drag){const step=drag*ease(18);yaw+=step;drag-=step;if(abs(drag)<1e-4)drag=0;}
      else if(fixed){ /* the player holds the view: neither the stick nor a locked target turns it */ }
      else if(target){
        const off=wrapAngle(atan2(target.x-hero.x,target.z-hero.z)-yaw),far=hypot(target.x-hero.x,target.z-hero.z);
        // Close targets swing wildly around the hero; let them move inside a cone instead.
        const slack=far<2?.9:.32;if(abs(off)>slack)yaw+=clamp((off-Math.sign(off)*slack)*2.6,-2.4,2.4)*dt;
      }else yaw+=followRate(mv,busy)*dt;
      yaw=wrapAngle(yaw);
      focus.x+=(hero.x-focus.x)*ease(11);focus.z+=(hero.z-focus.z)*ease(11);
      // A crowd needs room on both sides of the hero.
      wide+=(clamp(crowd/6,0,1)-wide)*ease(1.6);
      // A giant close by: step back and tilt up so its face clears the top of the screen.
      lift+=(clamp((tall-2)/2.6,0,1)-lift)*ease(1.8);
      const f=framing(aspect),s=sin(yaw),c=cos(yaw),back=(f.back+max(wide*1.7,lift*2.2))/zoom,up=1.4+(f.up+wide*.9-1.4)/zoom;
      const pivot={x:focus.x,y:1.6,z:focus.z};
      const want={x:clamp(focus.x-s*back,bounds[0],bounds[2]),y:up,z:clamp(focus.z-c*back,bounds[1],bounds[3])};
      const free=clearArm(blocks,pivot,want);
      arm+=(free-arm)*ease(free<arm?16:3);arm=min(arm,free+.04);
      at.x=pivot.x+(want.x-pivot.x)*arm;at.z=pivot.z+(want.z-pivot.z)*arm;
      // Against a wall the camera rises over the hero instead of sitting inside the model.
      at.y=pivot.y+(want.y-pivot.y)*arm+(1-arm)*2.6;
      const cover=max(under(at.x,at.z),under(focus.x,focus.z)*.75);roof+=(cover-roof)*ease(7);
      at.y+=(min(at.y,cloister?.[4]??2.7)-at.y)*roof;
      if(lid)at.y=min(at.y,lid);
      const ahead=f.ahead*arm;
      return {position:at,look:{x:focus.x+s*ahead,y:f.look+(1-arm)*.3+roof*.2+lift*.95,z:focus.z+c*ahead},fov:f.fov};
    },
  };
}

// One finger on the scene turns the view; two fingers stay with pinch zoom.
export function enableLook(canvas,{active,turn}){
  const down=new Map();
  const start=e=>{if(e.pointerType==='touch'&&active())down.set(e.pointerId,e.clientX);};
  const move=e=>{if(!down.has(e.pointerId))return;const dx=e.clientX-down.get(e.pointerId);down.set(e.pointerId,e.clientX);if(down.size===1&&active())turn(dx,canvas.clientWidth);};
  const end=e=>down.delete(e.pointerId);
  const types=[['pointerdown',start],['pointermove',move],['pointerup',end],['pointercancel',end]];
  for(const [n,f] of types)canvas.addEventListener(n,f);
  return()=>{for(const [n,f] of types)canvas.removeEventListener(n,f);down.clear();};
}
