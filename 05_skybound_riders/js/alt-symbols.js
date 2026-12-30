// Each button has an independent paint server (a selection panel and a
// paused HUD can coexist). Keyed by cast, no coordinates in the simulation.
const palette={
  bladeAlt:['#98fff5','#14eac9','#087987','#032638'],
  angelAlt:['#fff5b6','#ffbf50','#bf5d21','#361732'],
  pilotAlt:['#fff2ab','#ff8d30','#f0490e','#2e1330'],
  psyAlt:['#ffc4ff','#e079ff','#8434df','#240f55'],
  armorAlt:['#bdeaff','#39ceff','#2363b0','#061b45']
};
const blade='M0-39 6-26 3 10 12 7 10 13 2 17 2 26 4 29 0 33-4 29-2 26-2 17-10 13-12 7-3 10-6-26Z';
const feather='M-6 25C-17 23-22 18-26 11L-16 14Q-30 7-34-5L-21 1Q-35-8-38-24C-20-20-6-9-5 4Z';
function emblem(key,light,ice,metal,shade){
  const path=(d,fill=metal,stroke=shade,w=2,more='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${more}/>`;
  if(key==='bladeAlt')return [-34,34,0].map(a=>`<g transform="translate(0 ${a?3:0}) rotate(${a} 0 21) scale(${a?.78:1})">
    ${path(blade,metal,shade,3)}${path('M0-37 0 10 4-25Z',ice,'none')}
    ${path('M-10 10 0 12 10 10 0 17Z','#ffd478','none')}</g>`).join('');
  if(key==='angelAlt')return [1,-1].map(a=>`<g transform="scale(${a} 1)">
    ${path(feather,metal)}${path('M-9 19C-9 6-16-6-31-18Q-11-7-8 9Z',ice,'none')}</g>`).join('')+
    path('M0-38 16-14 6-18 5 5 0 32-5 5-6-18-16-14Z',metal,shade,3)+
    path('M0-36 0 22 5-20 13-16Z',light,'none')+
    `<ellipse rx="25" ry="6" cy="19" stroke="${light}" stroke-width="2.6" fill="none" transform="rotate(-10)"/>`;
  if(key==='pilotAlt')return path('M-20 31C-29-9-23-31 3-32C21-33 31-18 30-5L40-8 25 18 5-7 17-5C17-20 3-24-6-17C-14-10-19 2-20 31Z',metal,shade,3)+
    path('M-10-24Q16-38 23-5L29-7Q25-37-10-24Z',light,'none')+
    path('M-17 7-3-7-5 6 6 13-5 12-12 31-13 13-23 11Z','#fff2af')+
    path('M-30 12Q-35-12-23-24M24 30 31 17M15 29 19 21','none',light,2.4);
  if(key==='psyAlt')return `<g transform="rotate(21)">${[-1,1].map(i=>
    `<g transform="scale(${i} 1)">${path('M-5-34C-26-30-31 22-6 35C-18 16-16-20-5-34Z',metal)}
    ${path('M-19-29Q-37-8-23 23','none',ice,3)}</g>`).join('')}</g>`+
    path('M-40 9-6-5-9-17 37-11 4 16 0 6Z',metal,shade,2.6)+
    path('M-30 7 33-10 4 13 1 5Z',light,'none')+
    path('M20-32 22-25 29-23 22-21 20-13 18-21 11-23 18-25Z',light,'none');
  return path('M0-37 32-24 28 5Q25 22 0 36Q-25 22-28 5L-32-24Z',metal,shade,3)+
    path('M0-28 23-19 20 4Q18 15 0 27Q-18 15-20 4L-23-19Z',shade,ice,2)+
    path('M0-26 0 25Q-17 14-18 3L-21-18Z',ice,'none')+
    path('M3-22-15 3-3 3-7 22 14-5 2-5 9-22Z','#ffeb97',shade,2)+
    path('M-36 0-30 14-20 22M36 0 30 14 20 22','none',light,2.6);
}
let serial=0;
export function altSymbol(key,cls){
  const [light,ice,mid,shade]=palette[key],id='skill-'+(++serial);
  return `<svg class="ico ability secondary ${cls}" viewBox="-52 -52 104 104" aria-hidden="true" stroke-linejoin="round">
   <defs>
    <radialGradient id="${id}-d" cx=".48" cy=".43" r=".56">
     <stop stop-color="${ice}"/><stop offset=".57" stop-color="${mid}"/><stop offset=".93" stop-color="${shade}"/><stop offset="1" stop-color="${ice}"/>
    </radialGradient>
    <linearGradient id="${id}-m" x1=".25" y1="0" x2=".75" y2="1">
     <stop stop-color="white"/><stop offset=".26" stop-color="${light}"/><stop offset=".43" stop-color="white"/><stop offset=".50" stop-color="${mid}"/><stop offset=".7" stop-color="${light}"/><stop offset="1" stop-color="${ice}"/>
    </linearGradient>
   </defs>
   <circle r="49" fill="${shade}" stroke="url(#${id}-m)" stroke-width="3"/>
   <circle r="44" fill="url(#${id}-d)" stroke="${ice}" stroke-width="1"/>
   <path d="M-41 8Q-27-36 21-35Q-8-51-34-23Z" fill="white" opacity=".19"/>
   <path d="M-37 22Q-6 56 30 29Q-5 51-37 22" fill="${ice}"/>
   ${emblem(key,light,ice,'url(#'+id+'-m)',shade)}
   <path d="m27-31 2 5 8 2-8 1-2 7-1-7-7-1 7-2Zm-56 44 1 5 6 1-6 1-1 5-1-5-5-1 5-1Z" fill="white"/>
  </svg>`;
}
