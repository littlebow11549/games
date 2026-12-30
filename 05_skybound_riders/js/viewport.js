// The game has one layout surface. A wide browser tab, split view or an
// on-screen keyboard alone must not turn a portrait flight sideways.
function wideDevice(){
  const handheld=matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints>0 && /Android|iP(ad|hone|od)|Mobile|Macintosh/.test(navigator.userAgent));
  if(!handheld)return false;
  const type=window.screen.orientation?.type;
  if(type)return type.startsWith('landscape');
  if(typeof window.orientation==='number')return Math.abs(window.orientation)===90;
  return window.screen.width>window.screen.height;
}
export function watchViewport(onChange){
  const html=document.documentElement,source=document.querySelector('.backdrop source');
  let previous,wasWide,lastWidth,lastHeight;
  function fit(){
    const w=html.clientWidth,h=html.clientHeight;
    if(!w||!h)return;
    const wide=w>h && wideDevice();
    const framed=!wide && (w>h || w<320 || h<568);
    const signature=w+'x'+h+':'+wide;
    if(previous===signature)return;
    if(framed){
      // Small windows still have a full 320 x 568 layout, uniformly scaled.
      const scale=Math.min(w/320,h/568,1),height=h/scale;
      html.style.setProperty('--frame-width',Math.min(w/scale,Math.max(320,Math.round(height*9/16)))+'px');
      html.style.setProperty('--frame-height',height+'px');
      html.style.setProperty('--frame-scale',scale);
    }
    html.toggleAttribute('data-framed',framed);
    html.dataset.orientation=wide?'landscape':'portrait';
    if(wide!==wasWide)source.media=wide?'not all':'all';
    const changed=previous && wasWide!==wide;
    const toolbars=!changed&&lastWidth===w&&Math.abs(h-lastHeight)<Math.max(172,h*.25);
    lastWidth=w;lastHeight=h;
    wasWide=wide;
    previous=signature;
    onChange(!!changed,toolbars);
  }
  fit();
  for(const key of ['resize','orientationchange','pageshow'])window.addEventListener(key,fit);
  window.screen.orientation?.addEventListener?.('change',fit);
  window.visualViewport?.addEventListener('resize',fit);
  new ResizeObserver(fit).observe(html);
}
