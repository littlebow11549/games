import { impactGlyphs } from './impact-glyphs.js';

// Original cut lettering in a 100-unit em. Each radical is drawn with
// tapered wedges so the silhouette survives the small combat HUD scale.
const bar=(x,y,w,h=8)=>`M${x} ${y}q${w*.52} 2 ${w} -3l-3 ${h*.72} 3 ${h*.63}q${-w*.63} -1 ${-w+4} 2Z`;
const down=(x,y,h,w=10)=>`M${x-3} ${y}l${w+6} -3q-4 ${h*.52} -2 ${h-w*.47}l${-w-3} ${w*.94}q4 ${-h*.65} -1 ${-h-w*.47}Z`;
const box=(x,y,w,h,b=8)=>`M${x-3} ${y-3}Q${x+w*.54} ${y+2} ${x+w+4} ${y-5}L${x+w} ${y+5}V${y+h}l${-b} 4v-5H${x+b}l${-b-2} 6Q${x+2} ${y+h*.43} ${x-3} ${y-3}Z M${x+b} ${y+b}v${h-2*b}h${w-2*b}v${-h+2*b+2}Z`;
const dot=(x,y,w=12,h=16)=>`M${x} ${y}q${w*.73} 2 ${w} ${h*.58}l${-w*.63} ${h*.42}Z`;
const mouth=box(3,23,24,51,7);
const hand=bar(27,25,30,7)+down(38,5,91,9)+'M25 54L57 42L50 53L27 66Z';
const wheel=(x,y,w,h)=>bar(x,y,w,5)+box(x+4,y+h*.23,w-8,h*.43,5)+bar(x+5,y+h*.415,w-10,3)+bar(x-2,y+h*.79,w+4,5)+down(x+w/2-3,y-2,h,6);
const glyph={
  // 石 + 平
  peng:bar(0,13,42,10)+'M15 18L29 18Q22 44 -8 62Q9 41 15 18Z'+box(9,47,28,38,9)
    +bar(43,9,57,10)+dot(42,24,19,23)+'M88 20L102 25L77 47Z'+bar(38,51,66,11)+down(65,12,87,13),
  // 口 + 休. Keep the standing person clear of both the mouth and the tree.
  xiu:box(1,24,20,50,6)
    +'M42 1L54 4Q46 27 21 48L25 37Q38 19 42 1ZM32 34L42 24L40 93L30 101Z'
    +bar(47,30,56,9)+down(70,4,94,10)
    +'M65 36L75 35Q66 69 41 88Q59 62 65 36ZM79 34Q89 59 108 72L96 87Q80 64 79 34Z',
  pa:box(2,23,19,52,6)+hand
    +'M73 24L78 3L93 6L80 25Z'+box(64,26,34,61,8)+bar(65,53,32,7),
  ka:mouth+dot(54,1,16,12)+bar(32,15,67,7)+'M34 12L43 15L35 36L27 33ZM89 17L103 12L90 34L85 31Z'
    +'M52 24L63 28L57 33L93 30Q75 57 25 73L41 60Q66 51 76 39L51 41L29 53Z'
    +'M47 43Q74 55 104 55L93 67L38 46Z'+box(44,69,44,24,7),
  hong:wheel(24,5,55,42)+wheel(0,54,46,45)+wheel(54,54,46,45),
  pi:bar(13,4,76,5)+bar(4,14,93,5)+down(48,9,27,7)
    +'M4 12L13 16L6 34L-2 31ZM89 15L100 11L94 32L87 31Z'
    +bar(17,25,24,3)+bar(14,33,27,3)+bar(60,25,21,3)+bar(60,33,24,3)
    +box(10,46,33,16,5)+'M9 54L19 59Q15 87 -6 101Q6 81 9 54Z'+box(21,72,22,21,6)
    +dot(65,39,12,10)+bar(49,51,50,5)+dot(55,58,11,10)+'M82 57L92 58L77 69Z'
    +bar(46,69,56,5)+bar(51,82,45,5)+down(70,69,31,8),
  hua:mouth+bar(33,14,66,7)+down(44,4,24,8)+down(79,4,24,8)
    +bar(36,34,60,6)+bar(30,51,72,6)+bar(36,68,60,6)+bar(30,82,73,6)
    +down(61,35,65,9)+down(42,40,29,6)+down(82,40,29,6),
  qiang:'M14 5L25 3L41 26L31 29L20 16L-4 40Z'+bar(6,36,28,6)+bar(2,51,33,6)+down(16,36,52,7)
    +dot(1,63,10,17)+'M30 61L38 65L26 80ZM-3 88L37 77L32 87L0 99Z'
    +down(50,4,95,7)+down(38,11,25,6)+bar(37,32,18,5)+bar(35,51,19,5)
    +'M37 54L45 53Q43 85 27 94Z M73 2L84 5L79 11L102 7Q96 40 56 47Q83 32 90 17L73 19L57 29Z'
    +dot(67,22,10,10)+bar(60,56,43,6)+dot(62,68,13,14)+'M80 44L93 41L90 48L91 92L80 101L66 86L82 88Z',
  weng:box(2,24,21,50,6)+'M46 0L57 6L25 28ZM61 5L72 1L102 16L92 24Z M57 15L67 19L53 33L77 30L73 22L93 39L84 44L80 37L34 44Z'
    +bar(29,51,30,6)+bar(65,51,33,6)+'M52 53H60V94L52 101L40 87L52 89ZM89 53H97V94L89 101L77 87L89 89Z'
    +dot(30,62,13,13)+dot(67,62,13,13)+'M23 84L49 71L29 94ZM60 84L86 71L64 94Z',
};
const colors={
  weiyan:['#ff2015','#e62600','#ff9600','#fff334'],
  shenting:['#b326ff','#6306ba','#da7aff','#ffeaff'],
  baizhi:['#00d181','#00794d','#34eda5','#e2ffbd'],
  yueli:['#fff4c6','#e29527','#ffec82','#fffdf0'],
  hailan:['#37dbff','#005fce','#16dafa','#deffff'],
  shipo:['#ffc742','#bb4506','#ffad21','#ffefa5'],
};
const defaults={pi:'shenting',weng:'shenting',qiang:'yueli',hua:'hailan',xiu:'baizhi',ka:'shipo'};
let serial=0;

export function letterArt(id,hero,label) {
  const key=id.slice(4);
  if(!Object.hasOwn(glyph,key))return '';
  const [top,mid,low,tip]=colors[hero] ?? colors[defaults[key]] ?? colors.weiyan;
  const n='ewGlyph'+(++serial);
  if (label && !Object.hasOwn(impactGlyphs,label)) return '';
  const path=label ? impactGlyphs[label] : glyph[key];
  // Keep the counters of the dense characters open at mobile resolution.
  const edge=label ? 5.5 : ['hong','qiang','pi','hua'].includes(key)?4.6:6.8;
  return `<svg viewBox="-37 -22 177 152" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${n}g" x1="0" y1="0" x2=".12" y2="1">
        <stop stop-color="#fff7d9"/><stop offset=".07" stop-color="${top}"/>
        <stop offset=".38" stop-color="${mid}"/><stop offset=".54" stop-color="${low}"/>
        <stop offset=".79" stop-color="${tip}"/><stop offset=".94" stop-color="#fffde9"/>
        <stop offset="1" stop-color="${low}"/>
      </linearGradient>
      <path id="${n}" d="${path}"/>
    </defs>
    <g transform="matrix(1 -.105 -.23 1 11 5)" stroke-linejoin="miter" stroke-miterlimit="3">
      <path d="M-13 96L18 78L5 91ZM69 9L112 -5L83 18Z" fill="${low}" stroke="#100913" stroke-width="3"/>
      <use href="#${n}" x="-2" y="6" fill="#04030a" stroke="#04030a" stroke-width="${edge+2}"/>
      <use href="#${n}" fill="#120716" stroke="#09040b" stroke-width="${edge}"/>
      <use href="#${n}" fill="${mid}" stroke="${mid}" stroke-width="1.65"/>
      <use href="#${n}" fill="#fff5bd" y="-1.3" x="-.85" />
      <use href="#${n}" fill="url(#${n}g)" />
      <path fill="white" d="M74 8L82 6L83 0L84 6L90 7L84 8L82 13L82 8Z"/>
    </g>
  </svg>`;
}

// Prefer the open side above the hit. Only sample the HUD when a letter is requested.
export function letterSpot(w,h,sx,sy,avoid) {
  const size=Math.round(Math.max(74,Math.min(106,Math.min(w,h)*.23)));
  const a=size*.51,b=size*.44;
  const side=sx>.68 ? -1:1;
  for(const [dx,dy] of [[.84,-.75],[-.84,-.75],[1.12,-.1],[-1.12,-.1],[0,-1.22],[1.1,.55],[-1.1,.55]]){
    const x=sx*w+dx*size*side,y=sy*h+dy*size;
    if(x<a+3 || x>w-a-3 || y<b+4 || y>h-b-6)continue;
    if(!avoid.some(r=>x+a>r.left && x-a<r.right && y+b>r.top && y-b<r.bottom))return {x,y,size};
  }
  return null;
}

export function placeLetter(root,sx,sy,avoid) {
  const hud='#party,#objective,#room-name,#meter,#bossbar,#btn-help,.ew-minimap,#pad button,#dmg-layer .dmg,#ono-layer .ono,#quick-pass';
  const boxes=[...root.querySelectorAll(hud)].map(el=>el.getBoundingClientRect()).filter(r=>r.width && r.height);
  return letterSpot(innerWidth,innerHeight,sx,sy,boxes.concat(avoid));
}
