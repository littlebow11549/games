import { paint, TAU, sides, clamp } from './rig.js?v=r51';

export const hairDark = [
  paint(0x0b0a11,.43), paint(0x1d1c27,.36), paint(0x493c3e,.32),
  paint(0x282735,.38), paint(0x73564b,.39)
];
export const hairSilver = [
  paint(0x68758a,.51,0,.19), paint(0xb6bdd5,.34,0,.27), paint(0xf5fafb,.35,0,.35),
  paint(0xc9d9e8,.36,0,.29), paint(0xe0f6ff,.33,0,.32)
];
export const hairGold = [
  paint(0xb88152,.57,0,.23), paint(0xe3ae77,.49,0,.35), paint(0xffe8bf,.44,0,.5),
  paint(0xf3ca91,.45,0,.38), paint(0xfff4db,.44,0,.5)
];

// An underlying hairline fills the spaces between tapered, curving locks.
export function hairline(r,head,palette,volume=1) {
  const cols = r.n*2;
  r.patch(head,palette[0],cols,8,(u,v) => {
    const a = TAU*u, front = Math.cos(a);
    const base = front > 0 ? -.39 + front*.57 : -.39 + front*.82;
    const b = base + v*(Math.PI/2-base);
    const radius = Math.cos(b)*volume;
    return [.092*radius*Math.sin(a),.04+.125*Math.sin(b),.014-.115*radius*front,
      .7 + v*.29 + .14*Math.sin(a*12)];
  },true);
}

export function sweptHair(r,head,palette,{part = .022, lift = 1, sweep = 1} = {}) {
  hairline(r,head,palette);
  for (const s of sides) {
    // Broad asymmetrical wave with narrower catchlights toward the temple.
    const n = r.low ? 6 : r.high ? 11 : 8;
    for (let i=0;i<n;i++) {
      const p = i/(n-1), front = Math.max(0,1-p*3);
      const bob = .011*Math.sin(7.9*i+s*1.29);
      const height = lift * Math.sin(Math.PI * (p+.37)*.7);
      const arc = -.077 + p*.195;
      const q = Math.cos(p*1.5);
      const curl = s<0 ? 1.29 : .65;
      const path = [
        [part,.063+height*.079,arc,.011,.012,.66],
        [part*.89+s*.023,.081+height*.084+bob,arc-.023*q,.027,.019,.84],
        [part*.51+s*.059,.071+height*.076+bob,arc-.021*q,.024,.019,1.12],
        [s*.085,.029+height*.081+bob,arc-.009*q,.019,.017,1],
        [s*(.097+bob),.019+height*.052+bob,arc+.021*sweep,.015,.011,.89],
        [s*(.103+bob),.024+height*.044+bob,arc+.048*sweep,.01,.006],
        [s*(.115+bob*2),.041+height*.064+bob*1.6,arc+.087*sweep,.0001,.0001,1.35]
      ];
      for (let j=0;j<path.length;j++) {
        const sweepWeight = Math.sin(j/6*Math.PI);
        path[j][1] -= front*curl*.032*sweepWeight;
        path[j][2] -= front*curl*.026*sweepWeight;
      }
      const lock = r.high ? smoothPath(path) : path;
      r.stroke(head,palette[i%3===1?3:1],lock,[0,0,1],r.low?5:7);
      if (!r.low) {
        const edge = lock.map(([x,y,z,width,depth],j) => {
          const t = j/(lock.length-1);
          return [x+s*depth*Math.sin(Math.PI*t), y+depth*Math.cos(Math.PI*t),
            z-width*.6,.00012+width*.072,.00012+width*.073];
        });
        r.stroke(head,palette[i%4===1?4:2],edge,[0,0,1],4);
      }
    }
    // Wisps on the brow and nape break the symmetry of the cap.
    for (let i=0;i<(r.low?1:4);i++) {
      const p = i/4;
      const drop = (s<0?.075:.043)+.035*p;
      r.stroke(head,palette[i%2 ? 1:0],[
        [part,.12,-.072,.011,.008],[s*.029,.099,-.103,.019,.014],
        [s*(.051+.031*p),.075,-.112+.044*p,.016,.01],
        [s*(.053+.04*p),.094-.76*drop,-.092+.055*p,.009,.006],
        [s*(.04+.039*p),.081-drop,-.077+.038*p,.0003,.0002]
      ],[1,0,0],6);
    }
    for (let i=0;i<(r.low?3:6);i++) {
      const x=s*(.083-i*.012);
      const z=.042 + .012*i;
      r.stroke(head,palette[i%2===0?0:1],[
        [x,.079,z,.027,.025],
        [x,.014,z+.022,.026,.026],
        [x*.9,-.032,z+.029,.025,.022],
        [x*.84,-.057,z+.027,.014,.015],
        [x*.87,-.065-.012*Math.sin(i),z+.058,.0001,.0001]
      ],[0,1,0],6);
    }
  }
}

// Centred tangents for smoothly curved locks, preserving the designed taper.
export function smoothPath(path) {
  const contour = [];
  for (let i=0;i<path.length-1;i++) {
    const prev = path[Math.max(0,i-1)], a = path[i], b = path[i+1];
    const next = path[Math.min(path.length-1,i+2)];
    contour.push(a,a.map((x,k) => (9*(x+(b[k]??1))-(prev[k]??1)-(next[k]??1))/16));
  }
  contour.push(path.at(-1));
  return contour;
}

// A three-joint chain for loose ribbons and long hair. The root bends with
// the head or belt and the two outer segments follow with a phase delay.
export function flowChain(r,parent,name,x,y,z,length) {
  const a = r.bone(parent,name+'.A',x,y,z);
  const b = r.bone(a,name+'.B',0,0,length*.36);
  const c = r.bone(b,name+'.C',0,0,length*.34);
  function control(distance,x,y,width,thickness,shade=1) {
    const t = distance/length;
    return t < .5
      ? [x,y,distance,width,thickness,shade,b,clamp((t-.23)*3.71)]
      : [x,y,distance,width,thickness,shade,c,clamp((t-.52)*3.58),b];
  }
  return {a,b,c,length,control};
}
