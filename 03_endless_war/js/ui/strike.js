// Elemental contact cels in local strike coordinates. The positive X axis
// always points away from the attacker. The simulation owns playback time.
const TAU = 2 * Math.PI;
const clamp = v => Math.max(0, Math.min(1, v));
const ink = {
  weiyan:['#ff3708','#ff8b0d','#ffeb67'],
  shenting:['#6c20ff','#ba74ff','#bdefff'],
  baizhi:['#018ca7','#1cfacc','#b3fff6'],
};
const paths = new Map();
function paint(c, color, path) {
  if (!paths.has(path)) paths.set(path, new Path2D(path));
  c.fillStyle=color;
  c.fill(paths.get(path));
}
function glow(c, color, radius, intensity) {
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,color);g.addColorStop(.34,color+'98');g.addColorStop(1,color+'00');
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=intensity;
  c.fillStyle=g;c.fillRect(-radius,-radius,2*radius,2*radius);c.restore();
}

// Three tongues separate like the primaries of Bifang's wing.
function plumage(c,p) {
  for(let i=0;i<3;i++) {
    c.save();
    c.rotate([-.97,.54,-.18][i]+p*(i===1 ? .58:-.57));
    c.scale([.68,.81,1][i],i===1?-1:1);
    c.translate(p*23,0);
    const fire=c.createLinearGradient(0,0,84,0);
    fire.addColorStop(0,'#fffdb6');fire.addColorStop(.45,'#ffb512');fire.addColorStop(1,'#ff3202');
    paint(c,'#ea310c','M-7 4Q7 -17 32 -15L24 -10C47 -13 56 -1 77 -17Q71 -8 62 -5Q78 -8 90 -22C68 21 26 3 10 8Z');
    paint(c,fire,'M-8 2Q14 -14 37 -10L29 -6C44 -8 54 1 75 -11Q62 3 40 3L52 7Q24 4 6 9Z');
    paint(c,'#fffca3','M-3 0Q10 -9 25 -9L18 -5C38 -7 44 1 61 -4Q53 1 31 1L38 3L3 5Z');
    paint(c,'white','M-4 4Q9 -6 27 -4L21 -2L43 0Q16 0 7 5Z');
    paint(c,'#ffb310','M39 -18Q55 -18 64 -24Q56 -17 39 -18M65 2Q78 -1 87 -9Q80 0 65 2');
    c.restore();
  }
}

// Irregular barbs fork away from the spear. The white channel contracts
// inside its violet sheath instead of flashing the entire viewport.
function thunder(c,p) {
  for(let i=0;i<3;i++){
    c.save();c.rotate([-.86,.68,.04][i]+Math.sin(p*12+i)*.08);
    c.scale([.68,.8,1][i],(i===1?-1:1)*(1-p*.52));
    c.translate(p*18,0);
    const bolt='M-10 0L24 -11L21 -4L48 -14L43 -6L76 -11L103 -5L73 -8L35 0L39 -7L10 6L13 0Z';
    paint(c,'#6921dc','M-16 3L28 -14L25 -7L54 -18L47 -9L78 -13L109 -4L76 -6L30 5L34 -3L5 10L9 1Z');
    paint(c,'#d48aff',bolt);
    paint(c,'#c182ff','M31 -6L48 11L50 7L74 22L51 11L49 14ZM57 -8L72 -26L72 -20L88 -31L69 -16L70 -21Z');
    paint(c,'#fff','M-9 1L21 -8L18 -2L45 -11L40 -4L76 -10L96 -6L75 -9L37 -2L42 -9L14 3L17 -5Z');
    paint(c,'#e8fcff','M32 -4L49 12L51 9L66 18L51 10L49 13ZM60 -10L71 -23L68 -17Z');
    c.restore();
  }
  paint(c,'#fff','M-70 0L-4 -3L98 0L-3 3Z');
}

function tails(c,p) {
  for(let side of [-1,1]){
    c.save();c.scale(1,side);c.rotate(p*.72-.12);
    c.translate(11*p,0);
    paint(c,'#018fc4','M-13 0C4 -49 76 -43 62 -9C68 -29 45 -28 35 -10Q34 -16 37 -17Q22 3 -13 0');
    paint(c,'#11f3ce','M-11 0C5 -45 72 -42 62 -10C63 -31 44 -24 33 -12Q37 -20 40 -22C23 -18 30 -2 -11 0');
    paint(c,'#f1ffff','M-6 0C5 -30 53 -45 61 -20Q49 -36 24 -17L31 -19Q14 -4 -6 0');
    paint(c,'#a4fff0','M-16 10C-16 -23 40 -55 62 -32Q29 -51 -16 10M35 -7C60 -40 68 6 50 -10Q59 -11 54 -16Q52 -18 35 -7');
    c.restore();
  }
}

function motes(c,p,palette,fox,heavy) {
  for(let i=0;i<(heavy?36:24);i++){
    const a=i*2.39996, t=clamp(p*(1+(i%5)*.09)), dist=12+(1-(1-t)**2)*(48+i*29%53);
    c.save();c.globalAlpha*=1-t*t;
    c.translate(dist*Math.cos(a),dist*Math.sin(a)+t*t*12);c.rotate(a);
    if(!fox && i%3===1){
      c.globalAlpha*=1-t;
      paint(c,palette[0],'M-52 0 Q-19 -2 5 -1 L11 0 Q-18 2 -52 0');
      paint(c,palette[2],'M-26 0 L5 -.8 L10 0 L5 .8 Z');
    }
    if(fox && i%3===0){
      c.rotate(t*4);c.scale(.6+t,.6+t);
      paint(c,i%2?'#fff0f7':'#ffb6d6','M-5 0Q-3 -5 6 -3L4 0L6 1Q0 5 -5 0');
      paint(c,'#fff','M-5 0L4 -2L1 0Z');
    }else{
      c.scale((1-t)*(.4+i%4*.24),.46+(i%5)*.2);
      paint(c,palette[i%3],'M-16 0L6 -1.6L10 0L5 1.3Z');
      paint(c,'white','M-3 0L6 -.75L9 0L6 .75Z');
    }
    c.restore();
  }
}

export function createStrike(el,hero,heavy) {
  const size=Math.min(640,Math.ceil(Math.min(innerWidth,innerHeight)*(heavy ? .72:.54)*Math.min(devicePixelRatio,2)));
  el.width=el.height=Math.max(300,size);
  const c=el.getContext('2d'), id=hero.id, palette=ink[id] ?? [hero.css,hero.css,'#fff9cf'];
  const angle=Math.atan2(hero.face.z*.79,hero.face.x);
  const flip=hero.combo%2===0?-1:1;
  el.dataset.element=id;
  return (p)=>{
    c.setTransform(el.width/256,0,0,el.width/256,el.width/2,el.height/2);
    c.clearRect(-128,-128,256,256);
    c.save();c.globalCompositeOperation='screen';c.rotate(angle);c.scale(1,flip);
    c.globalAlpha=clamp((1-p)*2.1);
    glow(c,palette[0],98,.94*(1-p));
    c.save();
    const pulse=.45+.6*(1-(1-clamp(p*3.8))**3);
    c.scale(pulse,pulse*clamp(1.42-p*1.8));
    c.globalAlpha*=clamp(1.55-p*2.35);
    if(id==='weiyan') plumage(c,p);
    else if(id==='shenting') thunder(c,p);
    else if(id==='baizhi') tails(c,p);
    c.restore();
    motes(c,p,palette,id==='baizhi',heavy);
    const heat=clamp(.84-p*2.15);
    if(heat>0){
      glow(c,palette[1],56,.92*heat);
      c.scale(heat,heat);
      glow(c,'#fffad7',27,1);
      paint(c,'#ffffff','M-26 0Q-2 -1 -1 -14Q1 -2 42 0Q2 1 0 19Q-2 1 -26 0');
    }
    c.restore();
  };
}
