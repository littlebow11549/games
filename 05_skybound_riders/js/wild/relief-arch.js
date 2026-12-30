import * as T from '../../vendor/three/three.module.js';
import {noise,smooth,TAU} from '../math.js?v=r54-world';

// Both meshes sample the same sandstone span. The compressed centreline
// follows the flight probe, not a new obstacle. Only the exposed strata
// above and to the sides of the opening flare out into weathered shelves.
export function archStone(far){
  const cols=far?32:96,rows=far?8:16;
  const position=[],color=[],index=[];
  const bevel=t=>Math.sign(t)*Math.abs(t)**.72;
  for(let i=0;i<=cols;i++){
    const a=Math.PI*i/cols;
    const u=Math.cos(a),v=Math.sin(a),root=1-v;
    const width=(1.3-.5*v+.18*u)*(1.01+.25*Math.sin(13*u));
    const centreY=v+.041*Math.cos(u*8)+.035*Math.sin(u*4)-.29*root**5;
    const centreZ=.28*u+.185*Math.sin(u*6.6);
    // Joint planes cut across several beds at a time. Continue a fracture
    // over the crown and down both faces instead of carving a smooth tube.
    const band=noise(u*7.3+2.9,v*6.1)-.5;
    const joint=Math.abs(noise(19.4*u+.25*band,13.2*v)-.5);
    const breakage=smooth(.077,0,joint);
    for(let j=0;j<rows;j++){
      const t=TAU*j/rows;
      const r=bevel(Math.cos(t)),s=bevel(Math.sin(t));
      const wall=.155*width,depth=.186+.086*width;
      const y=centreY+wall*v*r;
      const x=u*(1.+wall*r)-.154*v;
      const flank=depth*s+centreZ;
      const strata=y-.113*x+.047*flank+.023*band;
      const bed=Math.sin(67*strata)+.71*Math.sin(117*strata-.8*x);
      const seam=smooth(-.62,-1.55,bed);
      const shelf=smooth(-.23,.52,bed);
      const block=noise(x*13.7+1.1*y,7.3*y+.96*flank)-.5;
      const chip=noise(x*49.1+9*flank,28.9*y-22.1*flank)-.5;
      const salts=.43*block+.17*chip-.17*seam+.103*shelf-.17*breakage;
      const outside=smooth(-.72,.55,r);
      const foot=smooth(.67,.96,root);
      const shoulder=smooth(.14,.62,u)*smooth(.84,.51,v);
      // A solid, broken shoulder facing the route frames the opening. The
      // lip erodes into a shallow ledge, not a row of radial knobs.
      const bench=smooth(.12,.71,v)*smooth(.98,.49,v)*smooth(.03,.69,u);
      const flankRock=smooth(.01,.84,s)*bench;
      const windward=.37*smooth(.62,.15,v)*smooth(.33,.72,u);
      const scale=1.+(.32*band+salts)*(.38+.62*outside)*(1.-.57*bench)+outside*(.08+.3*foot+windward+.22*bench)
        -.12*shoulder*smooth(.55,.85,Math.abs(s));
      const radius=1+wall*r*scale;
      position.push(
        u*radius-.154*v+.019*(chip+.64*block)+outside*windward*.13+flankRock*(.04+.023*shelf),
        centreY+v*(radius-1)+.016*chip+.014*band+.011*shoulder*bed+.03*outside*bench,
        centreZ+depth*s*(1.+.32*band+.31*block+.69*salts+.32*foot)+chip*.024+.018*shoulder*bed+flankRock*(.097+.042*block-.067*seam));
      const ao=(.86+.26*block+.31*chip+.11*shelf-.29*seam-.27*breakage)*(.81+.24*outside);
      color.push(ao*(1.+.1*band),ao*(.93+.22*shelf),ao*(1.+.17*breakage));
      if(i){
        const k=(i-1)*rows+j,l=(i-1)*rows+(j+1)%rows;
        index.push(k,k+rows,l,l,k+rows,l+rows);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setIndex(index);g.computeVertexNormals();
  return g;
}
