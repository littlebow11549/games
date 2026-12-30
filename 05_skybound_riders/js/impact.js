// Vibration is optional. The browser can schedule pulses, but the OS controls
// motor strength. A long strike, a second thump and a short tail finish well
// inside Flight's 1.65 s protection period. Never vibrate from the render loop.
const pattern=Object.freeze([240,45,155,55,80]);
const duration=pattern.reduce((a,b)=>a+b,0);

export function impactFeedback(settings,host=globalThis){
  let vibrate,until=0;
  try{
    const nav=host.navigator;
    if((nav?.maxTouchPoints>0||host.matchMedia?.('(pointer: coarse)')?.matches)
       &&typeof nav?.vibrate==='function')vibrate=nav.vibrate.bind(nav);
  }catch{/* A restricted frame can deny access to the API. */}
  function stop(){
    const end=until;
    until=0;
    if(end && host.performance.now()<end){
      try{vibrate(0);}catch{/* Already suspended by the system. */}
    }
  }
  function pulse(){
    if(!vibrate||!settings.vibration||host.document?.hidden)return false;
    const now=host.performance.now();
    if(now<until)return true;
    try{
      if(!vibrate(pattern))return false;
      until=now+duration;
      return true;
    }catch{return false;}
  }
  if(vibrate){
    host.addEventListener('pagehide',stop);
    host.document.addEventListener('visibilitychange',()=>{if(host.document.hidden)stop();});
  }
  return {supported:!!vibrate,pulse,stop};
}
