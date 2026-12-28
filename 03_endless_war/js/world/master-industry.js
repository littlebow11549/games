// EW-MASTER | Storm City, Thunder Tower, open pit and foundry.
// All scenery uses the host island's material batches and disposal lifecycle.
import * as THREE from 'three';
import { masterOn } from '../core/config.js';

const TAU = 2 * Math.PI;
const alloy = 0xb4c6e6, soot = 0x464561, copper = 0xffbb64, rim = 0xffefbe;
const ice = 0x77ddff, fire = 0xff9238;
const sides = [-1, 1];
function radial(n, x, z, r, draw) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    draw(x + r * Math.sin(a), z + r * Math.cos(a), a, i);
  }
}

// Tapered floating district: glazed galleries, ivory fascia, roof lantern,
// exposed ribs and split pennants. Everything is outside the fighting deck.
function aerie(k, x, y, z, levels, accent, banner) {
  k.drum('rock', soot, x, y - 2.1, z, 2.3, .27, 4.2, 10);
  for (let j = 0; j < levels; j++) {
    const h = y + j * 1.36, q = 2.32 - j * .42;
    k.drum('steel', alloy, x, h, z, q + .2, q, .33, 16);
    k.drum('glow', accent, x, h + .22, z, q, q, .08, 16);
    k.drum('ceramic', 0x327fb0, x, h + .64, z, q - .34, q - .19, .84, 16);
    k.drum('ceramic', 0xcfdffa, x, h + 1.08, z, q - .48, q -.12, .48, 16);
    k.drum('brass', copper, x, h + 1.32, z, q - .38, q - .25, .12, 16);
    radial(16, x, z, q - .2, (px, pz, a, i) => {
      k.box(i % 2 ? 'steel' : 'brass', i % 2 ? soot : copper, px, h + .68, pz, i % 2 ? .09 : .18, .98, .26, a, -.22);
      if (i % 2 === 0) k.box('glow', rim, px, h + .65, pz, .065, .45, .35, a);
    });
  }
  const top = y + levels * 1.36;
  k.drum('ceramic', alloy, x, top, z, .75, 1.22, .18, 12);
  radial(6, x, z, .59, (px, pz, a, i) => {
    k.drum('brass', copper, px, top + .46, pz, .045, .17, .96, 5);
    k.drum('glow', accent, px, top + .95, pz, .01, .06, .24, 5);
  });
  k.drum('steel', alloy, x, top + 1.12, z, .045, .15, 2.25, 8);
  if (banner) for (let i = 0; i < 2; i++) {
    const h = top + 2.19 - i * .48, tail = x + banner * (2.1 - i * .55);
    k.sheet(i ? 0xff8a32 : 0xff4124,[x,h,z],[x,h-.44,z],[tail,h-.36,z+.46],[tail+banner*.36,h-.22,z+.52],8,.18);
  }
}

export function tackDrum(k, r) {
  if (!masterOn()) return;
  k.drum('wood', 0xda3424, 0, .73, 0, r * 1.07, r * 1.07, .38, 18);
  k.hoop('brass', rim, 0, 1.205, 0, r * .79, .026);
  k.hoop('brass', copper, 0, 1.205, 0, r * .38, .022);
  radial(16, 0, 0, r * .94, (x, z) => k.drum('glow', rim, x, 1.256, z, .036, .067, .064, 6));
  radial(8, 0, 0, r * 1.07, (x, z, a) => k.box('brass', rim, x, .73, z, .17, .17, .08, a, 0, .79));
}

// Cutter wheel with paired faces, hub bearings, replaceable teeth and truss.
function cutter(k, x, z, dir) {
  const y = 1.24, rear = x + dir * 3.9;
  for (const dy of [-.32, .32]) k.beam('steel', alloy, [rear, y + dy + 1, z], [x, y + dy, z], .15);
  for (let i = 0; i < 6; i++) {
    const end = n => [x + dir * .65 * n, y + n/6 + (n%2 ? .3 : -.3), z];
    k.beam('brass', copper, end(i), end(i+1), .11);
  }
  k.box('steel', soot, rear, .28, z, .65, 4.8, .86);
  k.drum('steel', alloy, x, y, z, 1.24, 1.24, .56, 20, 0, Math.PI/2);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU/12;
    k.box('steel', i%2 ? rim : alloy, x + Math.cos(a)*1.28, y + Math.sin(a)*1.28, z, .41,.28,.6,0,0,a+.48);
  }
  k.drum('steel', soot, x, y, z+.31, 1,1,.17,18,0,Math.PI/2);
  k.hoop('glow', fire, x,y,z+.41,.83,.044,0,0);
  k.drum('brass', copper, x,y,z+.48,.35,.5,.22,8,0,Math.PI/2);
  k.drum('steel', alloy, x,y,z+.64,.16,.24,.13,6,0,Math.PI/2);
}

function cliff(k, x, z, seed, hot) {
  // Staggered shelves of fractured schist and exposed veins.
  for (let i = 0; i < 7; i++) {
    const px = x + (i - 3) * .62, h = .84 + Math.sin(i*1.37 + seed)*.41;
    const slab = new THREE.DodecahedronGeometry(1,0);
    slab.scale(.77,h, .81);
    k.add('rock', [0xb79085,0x92859c,0xe9b693][i%3], slab, k.place(px, -.06, z, i, .2, -.29));
    if ((i+seed)%3 === 0) for (let n = 0; n < 3; n++) {
      const a = (n - 1)*.46, l = (n === 1 ? 1.25 : .77)*h;
      k.drum('ceramic', hot ? 0xfa6330 : 0x8c79ec, px+a*.62, h*.65+l*.32,z+.16,.06,.22,l,5,n,.18,-a);
      k.drum('glow', hot ? 0xffd15f : 0xefd7ff, px+a*.62 + Math.sin(a)*l*.51,h*.65+l*(.32+.54*Math.cos(a)),z+.16+l*.09,0,.079,.24,5,n,.18,-a);
    }
  }
}

function furnace(k, x, z, r, y, h, color) {
  k.drum('steel', soot, x, y, z, r, r*.82, h, 20);
  for (const dy of [-.29,.26]) {
    k.drum('brass', copper, x,y+h*dy,z,r*1.036,r*1.05,.19,20);
    k.drum('glow', color, x,y+h*dy+.135,z,r*1.025,r*1.025,.07,20);
  }
  radial(18,x,z,r,(px,pz,a,i)=>{
    k.box('steel', i%2 ? alloy : soot,px,y,pz,.19*r,h*.52,.14*r,a);
    k.box('glow', i%3 ? color : rim,px,y,pz,.056*r,h*.34,.15*r,a);
  });
  const top = y+h*.5;
  k.drum('glow', color,x,top+.04,z,r*.9,r*.9,.1,22);
  k.hoop('steel', alloy,x,top+.05,z,r*.94,.112*r);
  k.hoop('glow', rim,x,top+.08,z,r*.67,.034*r);
}

// Direct paint on the generated deck before its first upload. Rings stop short
// of the central emblem. Edge reflections are tinted by each island's lamps.
function plate(deck, r, zone, seed) {
  const image = deck.material.map.image, c = image.getContext('2d');
  const w = r.w, h = r.h, mine = zone === 'mine', hot = zone === 'forge';
  const lamp = { sky: '#61bbff', tower: '#42fff8', mine: '#ffb159', forge: '#ffad62' }[zone];
  c.save();
  c.setTransform(image.width/w,0,0,image.height/h,0,0);
  for (const side of sides) {
    const x = side < 0 ? 0 : w;
    const edge = c.createLinearGradient(x,0,x-side*2.1,0);
    edge.addColorStop(0,'#080916b7'); edge.addColorStop(1,'#15122000');
    c.fillStyle = edge; c.fillRect(x,0,-side*2.1,h);
    for (let i = 0; i < 3; i++) {
      const z = h*(.12+i*.38), radius = Math.min(5,w*.37);
      const pool = c.createRadialGradient(x,z,.04,x,z,radius);
      pool.addColorStop(0,lamp+(hot?'58':'9f')); pool.addColorStop(.42,lamp+(hot?'22':'42')); pool.addColorStop(1,lamp+'00');
      c.fillStyle = pool; c.fillRect(x,z-radius,-side*radius,radius*2);
    }
  }
  die(c,w,h,zone,r.id);
  if (['camp','train','prison'].includes(r.id)) workshop(c,w,h,r.id);
  if (!mine && !['bridge','train','balcony','courier','vault','secret','rest','arena','satW','satE','forge','ore'].includes(r.id)) {
    const radius = Math.min(w,h)*.302;
    c.translate(w/2,h/2);
    const gradient = c.createLinearGradient(-radius, -radius, radius, radius);
    ['#b16735','#ffe5aa','#956535','#fff1bb','#734835','#ffedb2','#a77947'].forEach((v,i)=>gradient.addColorStop(i/6,v));
    const arc = (d,t,col,a=0,b=TAU) => {
      c.beginPath(); c.arc(0,0,d,a,b); c.lineWidth=t; c.strokeStyle=col; c.stroke();
    };
    arc(radius,.32,'#0a1425a8');
    arc(radius+.16,.05,gradient); arc(radius-.16,.043,gradient);
    const n = 8 + seed%4 * 2;
    for (let i = 0; i < n; i++) {
      const a = i*TAU/n, b = (i+1)*TAU/n;
      arc(radius,.085,lamp,a+.05,b-.05);
      for(let j=1;j<=4;j++) arc(radius+.25,.115,gradient,a+j*.017,a+j*.017+.008);
      c.save(); c.rotate(a); c.translate(radius,0); c.rotate(Math.PI/4);
      c.fillStyle='#412919'; c.fillRect(-.19,-.19,.38,.38);
      c.fillStyle='#f4c277'; c.fillRect(-.14,-.14,.28,.28);
      c.fillStyle='#091323'; c.fillRect(-.087,-.087,.174,.174);
      c.restore();
    }
  }
  c.restore();
}

// Guard rails have an inset emitter and pressure clamps. Anchors sit below
// threshold height, so no ramp, lift or transit path acquires an obstacle.
function rail(k,x,z,hot) {
  k.box('steel',soot,x,-.08,z,.44,.26,2.1);
  k.box('glow', hot ? fire : ice,x,.06,z,.12,.03,1.72);
  for (const d of sides) {
    k.box('brass',copper,x,.07,z+d*.94,.52,.12,.16);
    k.box('steel',alloy,x,.04,z+d*.68,.44,.095,.064);
  }
}

export function industry(k,r,deck,zone) {
  if (!masterOn()) return;
  const seed = [...r.id].reduce((a,b)=>a+b.charCodeAt(0),0);
  const sky = zone==='sky', tower = zone==='tower', hot = zone==='forge';
  plate(deck,r,zone,seed);
  if(zone==='mine' && ['shaft','plant','conveyor'].includes(r.id)) tram(k,r);
  for (const s of sides) {
    const x = r.cx + s*Math.min(5.7, r.w*.31), z = r.z0;
    for (const t of [.12,.5,.88]) rail(k, r.cx + s*(r.w*.5-.33), z + t*r.h, !sky && !tower);
    if (sky || tower) {
      const n = 2 + ((seed+s+1)%3===0 ? 1 : 0);
      const pennant = tower ? 0 : s;
      // The first tower lift crosses a four-metre gap directly south of Drum Hall.
      const base = tower && r.id === 'start' ? -6.65 : -3.2;
      aerie(k,x,base,z-4.3,n,tower ? 0x97fff6 : ice,pennant);
      if (sky && ['start','market','weather','platform'].includes(r.id) && s===1)
        aerie(k,r.cx-3.6,-10,r.z1+1.8,2,ice,1);
    } else {
      cliff(k,x,z-1.5,seed+s,hot);
      if (hot) {
        const cold = r.id === 'satW';
        furnace(k,x+s*1.75,z-3,1.38,-.86,3.6,cold ? ice : fire);
      } else if (['pit','shaft','plant','conveyor','start','lift'].includes(r.id) && s === (seed%2 ? -1 : 1)) {
        cutter(k,x,z-2.2,s);
      } else {
        k.box('steel',alloy,x,.63,z-.69,.15,3.8,.15);
        k.box('steel',soot,x,2.53,z-.69,1.28,.85,.42,0,-.46);
        for(const q of sides) for (let i=-1;i<=1;i++)
          k.box('glow',rim,x+i*.36,2.41+q*.153,z-.43+q*.076,.31,.23,.04,0,-.46);
      }
    }
  }
  if (hot && r.id === 'boss') furnace(k,r.cx,r.z0-9,6.78,1.1,4.2,fire);
  if (tower && r.id==='summit') {
    radial(12,r.cx,r.cz,Math.min(r.w,r.h)*.365,(x,z,a)=>{
      k.box('brass',rim,x,.017,z,.41,.034,.83,a);
      k.box('glow',ice,x,.038,z,.12,.012,.62,a);
    });
  }
}

// Small prop-scale metalwork shares the original collision silhouette.
export function fittings(k,x,z,r,kind) {
  if (!masterOn()) return;
  if (kind === 'mill') {
    const front=z+r*1.18+.13;
    k.hoop('brass',rim,x,1.71,z,r*.78,.047);
    k.hoop('glow',ice,x,1.72,z,r*.72,.027);
    k.drum('brass',rim,x,2.43,z,.062,.36*r,.51,8);
    k.drum('glow',ice,x,2.71,z,.015,.09,.23,6);
    for(let i=0;i<4;i++) {
      const a=i*TAU/4+.61, dx=Math.cos(a),dy=Math.sin(a);
      k.box('brass',copper,x+dx*.51*r,1.38+dy*.51*r,front,1.08*r,.09,.09,0,0,a);
      k.box('ceramic',i===0?0xff6e2f:rim,x+dx*.66*r-dy*.15,1.38+dy*.66*r+dx*.15,front,.71*r,.24,.04,0,0,a);
    }
    k.drum('glow',ice,x,1.38,front+.06,.099,.21,.12,10,0,Math.PI/2);
  } else if (kind === 'pillar' || kind === 'support') {
    const big = kind === 'pillar', y = big ? 3.16 : 2.42;
    radial(8,x,z,r*(big ? .925:.51),(px,pz,a,i)=>{
      k.box('brass',i%2 ? copper : rim,px,big?1.54:1.1,pz,.16,big?1.51:1.07,.18,a);
      k.box('glow',fire,px,big?1.54:1.1,pz,.05,big ? .96:.58,.195,a);
    });
    k.hoop('brass',rim,x,y,z,r*.62,.063,0,Math.PI/2,16);
    if (big) k.hoop('glow',rim,x,y+.04,z,r*.41,.033,0,Math.PI/2,16);
  } else if (kind === 'anvil') {
    k.hoop('brass',copper,x,.28,z,r,.057,0,Math.PI/2,8);
    k.box('ceramic',alloy,x,1.039,z,1.56,.056,.77);
    k.box('glow',rim,x-.22,1.119,z,.52,.031,.12);
    for(const s of sides) {
      k.box('brass',rim,x+s*.54,.9,z,.086,.33,.79);
      k.box('glow',fire,x+s*.54,.9,z+.41,.06,.19,.02);
    }
  } else if(kind==='pump' || kind==='tower') {
    const y=kind==='pump'?1.78:2.93;
    k.hoop('brass',rim,x,y,z,.53*r,.063);
    radial(6,x,z,.4*r,(px,pz,a)=>k.box('steel',alloy,px,y,pz,.13,.1,.56*r,a+.44));
  }
}

// Recessed quarry tram beds follow the painted rails exactly.
function tram(k,r) {
  const x = r.id==='shaft' ? r.cx : r.x0+(r.id==='plant'?9:14);
  const h = r.id==='conveyor'?9:r.h;
  for(const s of sides) {
    k.box('steel',alloy,x+s*.62,.019,r.z0+h/2,.13,.066,h);
    k.box('ceramic',rim,x+s*.62,.056,r.z0+h/2,.052,.01,h);
    for(let j=.2;j<h;j+=.75) {
      k.box('brass',copper,x+s*.74,.042,r.z0+j,.28,.07,.18);
      k.drum('steel',alloy,x+s*.8,.097,r.z0+j,.067,.083,.06,6);
    }
  }
}

function die(c,w,h,zone,room) {
  // Rolled bronze kerbs, expansion joints, inset pressure fasteners.
  const rim = (u,v,a,b,radius) => {
    c.beginPath(); c.roundRect(u,v,a,b,radius);
    for(const [d,tint] of [[.45,'#211827'],[.32,'#ffbb69'],[.245,'#654032'],[.124,'#34252b'],[.036,'#ffe2a8']]){
      c.lineWidth=d; c.strokeStyle=tint; c.stroke();
    }
    for (const side of [v,v+b]) {
      for (let x=u+radius;x<=u+a-radius;x+=1.34){
        c.fillStyle='#302126'; c.fillRect(x-.15,side-.24,.3,.48);
        c.fillStyle='#ba8151'; c.fillRect(x-.1,side-.21,.2,.4);
        c.fillStyle='#fff3c9'; c.fillRect(x-.061,side-.124,.122,.12);
      }
    }
  };
  if (zone==='mine' && room==='pit') {
    for(const u of [1.4,4.4,7.4]) rim(u,u,w-2*u,h-2*u,2.6);
    for(const u of [2.3,5.4]) {
      c.lineWidth=.11;c.strokeStyle='#e3b28298'; c.setLineDash([.38,.27]);
      c.beginPath(); c.roundRect(u,u,w-2*u,h-2*u,2.3); c.stroke();
    }
  }
  if(zone==='forge' && room==='forge') {
    rim(2,10.6,w-4,5,.29);
    c.save();c.translate(w*.5,13.1);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12); c.fillStyle='#684338';c.fillRect(1.29,-.14,.52,.28);
      c.fillStyle='#e4a968';c.fillRect(1.38,-.074,.3,.15);
    }
    for(const [radius,tone] of [[1.3,'#201621'],[1.18,'#f4c087'],[1.06,'#714633']]){
      c.beginPath();c.arc(0,0,radius,0,TAU);c.strokeStyle=tone;c.lineWidth=.11;c.stroke();
    }
    c.fillStyle='#5c3334';
    c.fill(new Path2D('M-.78 -.37 L.33 -.37 L.33 -.51 L.76 -.51 L.76 -.14 L.44 -.14 Q.11 -.04 .23 .3 L.47 .37 L.47 .57 L-.45 .57 L-.45 .37 L-.24 .3 L-.24 -.02 Q-.74 -.15 -.78 -.37'));
    c.restore();
  }
}

// Flush fittings sit on the original deck, never on a transit link.
// Coordinates are relative to the car or to the quarry's control circles.
function workshop(c,w,h,id){
  c.save();
  c.translate(w/2,h/2);
  const brass=c.createLinearGradient(-4,-4,5,4);
  ['#704022','#eda057','#ffdea2','#6a3c23','#ad7047','#ffe59d','#8e4e32'].forEach((col,i)=>brass.addColorStop(i/6,col));
  function draw(path,...bands){
    for(const [width,color] of bands){c.lineWidth=width;c.strokeStyle=color;c.stroke(path);}
  }
  const pipe=[[.38,'#180f17'],[.30,brass],[.20,'#353141']];
  const ring=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p;};
  if(id==='train'){
    for(const s of sides){
      c.save();c.scale(1,s);
      draw(new Path2D('M-10 2.8H-2L-1.3 3.5H1.3L2 2.8H10'),...pipe,[.055,'#94efff']);
      for(const q of sides){
        c.save();c.scale(q,1);
        for(let i=0;i<8;i++){
          const x=2.42+i*.96;
          c.fillStyle='#221b35';c.fillRect(x,2.15,.75,.44);
          c.fillStyle=brass;c.fillRect(x,2.16,.75,.075);c.fillRect(x,2.51,.75,.04);
          for(let j=1;j<5;j++){c.fillStyle='#738599';c.fillRect(x+j*.14,2.26,.046,.20);}
        }
        draw(ring(1.98,2.8,.23),[.22,'#1d1c28'],[.12,brass]);
        c.restore();
      }
      c.restore();
    }
  }else if(id==='camp'){
    draw(ring(0,0,3.1),...pipe,[.055,'#ffbe68']);
    for(let k=0;k<12;k++){
      c.rotate(TAU/12);
      c.fillStyle='#211d24';c.fillRect(-.28,2.76,.56,.62);
      c.fillStyle=brass;c.fillRect(-.21,2.79,.42,.55);
      draw(ring(0,3.06,.091),[.08,'#36272a']);
    }
    for(const s of sides){
      c.save();c.scale(s,1);
      draw(new Path2D('M2.73 1.46 L4.42 2.6 V6 L3.6 6.82 V11'),...pipe,[.06,'#ee9a4c']);
      for(let j=0;j<6;j++){c.fillStyle=brass;c.fillRect(4.14,2.85+j*.54,.56,.095);}
      c.restore();
    }
  }else{
    for(const s of sides){
      c.save();c.scale(s,1);
      draw(new Path2D('M0 3.8H1.9L3.6 2.1V-2.2L5.4 -4V-9'),...pipe,[.074,'#c774ff']);
      draw(new Path2D('M0 4.27H2.2L4.1 2.38V-1.93L5.88 -3.71V-9'),...pipe);
      for(const z of [-1.6,-.25,1.1]){
        c.fillStyle='#271621';c.fillRect(3.27,z,1.2,.4);
        c.fillStyle=brass;c.fillRect(3.31,z+.06,1.12,.25);
        c.fillStyle='#352d39';c.fillRect(3.64,z+.12,.48,.14);
      }
      c.restore();
    }
  }
  c.restore();
}
