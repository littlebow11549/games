// Pointer events give a mouse, one thumb and a two-finger pinch the same
// camera. Track movement in layout pixels, including scaled desktop frames.
export function mapGestures(node,actions,signal){
  const fingers=new Map();
  let tap=null,previous=null;
  const point=e=>{
    const r=node.getBoundingClientRect();
    return {x:(e.clientX-r.left)*node.clientWidth/r.width,y:(e.clientY-r.top)*node.clientHeight/r.height};
  };
  function gesture(){
    const [a,b]=fingers.values();
    if(!a)return null;
    if(!b)return {...a,span:0};
    return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,span:Math.max(6,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  node.addEventListener('pointerdown',e=>{
    if(e.button!==0||fingers.size===2)return;
    node.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,point(e));
    previous=gesture();tap=fingers.size===1?previous:null;
  },{signal});
  node.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,point(e));
    const now=gesture();
    if(tap&&Math.hypot(tap.x-now.x,tap.y-now.y)<5)return;
    tap=null;
    actions.move(previous,now,previous.span?now.span/previous.span:1);
    previous=now;
  },{signal});
  function release(e){
    if(!fingers.delete(e.pointerId))return;
    if(e.type==='pointerup'&&tap)actions.tap(tap);
    previous=gesture();tap=null;
  }
  for(const key of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(key,release,{signal});
  node.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=point(e);
    actions.move(p,p,Math.exp(-Math.sign(e.deltaY)*Math.min(Math.abs(e.deltaY)*.003,.34)));
  },{signal,passive:false});
  node.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[62,0],ArrowRight:[-62,0],ArrowUp:[0,62],ArrowDown:[0,-62]}[e.key];
    if(delta){
      const [x,y]=delta;
      actions.move({x:0,y:0},{x,y},1);
    }else if(['+','=','-'].includes(e.key))actions.zoom(e.key==='-'?.65:1.54);
    else if(e.key==='Home')actions.center();
    else return;
    e.preventDefault();
  },{signal});
}
