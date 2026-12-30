import {architecture} from './architecture.js?v=r52-ar122';

const {sin,cos,PI} = Math;
const cold = 0xe7f7ff, amber = 0xffac46;
const deck = 0x464e5b, trim = 0xc1cacf, column = 0x738296;

// Road axes are x at angle 0 and +z at -PI/2. Width and elevation are collidable,
// while small strips of paint and luminaires intentionally remain cosmetic.
export function express(ctx, name, x,y,z, length,angle=0, width=28, style='road') {
  const a=architecture(ctx,name);
  const {collision:c}=ctx;
  const axis = (s,v,h)=>[x+cos(angle)*s+sin(angle)*v, y+h, z-sin(angle)*s+cos(angle)*v];
  const slab = (s,v,h,w,t,d,color,e=0)=>a.box(...axis(s,v,h),w,t,d,color,e,angle);
  const edge=width*.5;
  const bridge=style!=='road';
  slab(0,0,-1,length,3,width,deck);
  const detailed=ctx.study&&ctx.id==='taipei'&&bridge;
  if(!detailed)slab(0,0,-2.85,length,1.2,width*.81,column);
  else {
    // Recessed channels, transverse girders and navigation lights. The
    // underside stays just above the same -3.5 m collision boundary.
    slab(0,0,-2.69,length,.58,width*.84,0x45576c);
    for(const v of [-.38,-.18,.18,.38]){
      slab(0,v*width,-3.19,length,.58,.64,0x69818d);
      slab(0,v*width,-3.46,length,.05,.88,0x42586e);
    }
    const count=Math.ceil(length/14);
    for(let j=1;j<count;j++){
      const u=length*(j/count-.5);
      slab(u,0,-3.2,.39,.52,width*.805,0x667487);
      if(j%2)continue;
      for(const k of [-1,1]){
        const hue=k<0?0xffa957:0xe3e7dc;
        slab(u,k*edge*.55,-3.47,2.5,.04,.34,hue,3.65);
        a.light(...axis(u,k*edge*.55,-3.49),1.19,hue);
      }
    }
  }
  c.box(x,y-3.5,z,length,width,y+1.56,angle);
  for(const side of [-1,1]){
    slab(0,edge*side,-.6,length,3.5,1.5,trim);
    slab(0,(edge+.78)*side,.52,length,detailed?.154:.52,.5,side>0? amber:cold,detailed?.93:1.7);
    slab(0,side*(edge-1.56),.53,length,.13,.26,trim,.22);
    slab(0,side*.35,.61,length,1.26,.5,trim);
    for(let s=-length*.49;s<length*.5;s+=23) {
      const line=(u,v)=>axis(s+u,side*width*.25+v,.616);
      a.quad(line(-5,.14),line(5,.14),line(5,-.14),line(-5,-.14),trim,.34);
    }
  }
  const span = Math.min(length*.66,575);
  const n = Math.round(length/96);
  for(let i=1;i<n;i++) {
    const s=length*(i/n-.5);
    if(bridge && Math.abs(s)<(style==='girder'?42:span*.49)) continue;
    const [px,py,pz]=axis(s,0,-2);
    slab(s,0,-y*.51-8,7,y+12,10,column);
    slab(s,0,-4.35,10,3,width*.75,column);
    c.box(px,-15,pz,7,10,py,angle);
    if(i%2) {
      const p=axis(s,-edge*.94,.4);
      a.beam(p,axis(s,-edge*.94,8),.22,trim);
      a.beam(axis(s,-edge*.94,8),axis(s,-edge*.68,8),.19,trim);
      slab(s,-edge*.68,8,1.64,.44,.71,amber,4.2);
      a.light(...axis(s,-edge*.68,7.65),7.7,amber);
    }
  }
  if(style==='arch'){
    const height=ctx.id==='taipei' ? 57:101;
    const arch=ctx.id==='taipei' ? 0xffb15e:0xb12b2c;
    for(const side of [-1,1]) {
      const node = i=>axis((i/24-.5)*span,side*edge,height*sin(i*PI/24));
      for(let i=0;i<24;i++){
        a.beam(node(i),node(i+1),3.2,arch,detailed?.93:ctx.id==='taipei'?1.86:.23,6);
        c.beam(node(i),node(i+1),3.1);
        if(i%2===1){
          const p=axis((i/24-.5)*span,side*edge,1);
          a.beam(p,node(i),.52,trim,.45);
          c.beam(p,node(i),.56);
        }
        if(i%4===0 && i>0 && side>0) a.beam(node(i),axis((i/24-.5)*span,-side*edge,height*sin(i*PI/24)),1.6,0xcf4640,.3);
      }
    }
  } else if(bridge&&style!=='girder') {
    const gate=style==='suspension';
    const height=gate?125:139;
    for(const end of [-1,1]) {
      const s=span*.5*end;
      slab(s,0,-y*.5-8,20,y+16,width*1.43,column);
      const [px,,pz] = axis(s,0,0);
      c.box(px,-18,pz,20,width*1.43,y,angle);
      for(const side of [-1,1]){
        const p=axis(s,side*(edge+3),0), q=axis(s,side*(gate?edge+3:1.9),height);
        a.beam(p,q,6.45,trim,.33,4,4.28);
        c.beam(p,q,5.16);
        a.orb(...q,1.72,0xff261d,4,6);
        if(!gate) {
          for(let i=1;i<=9;i++){
            const taper=.58+.42*i/9;
            const t=axis(s,side*3,height*taper-2);
            for(const dir of [-1,1]){
              const b=axis(s+dir*span*.5*i/9,side*edge,1);
              a.beam(t,b,.56,0xf8ece1,.61);
              c.beam(t,b,.62);
            }
          }
        }
      }
      if(gate) {
        for(const h of [height-4,height-31]) {
          slab(s,0,h,7,7,width+6,trim,.35);
          c.box(px,y+h-3.5,pz,7,width+6,y+h+3.5,angle);
        }
      }
    }
    if(gate) {
      for(const side of [-1,1]) {
        const node=i=>axis((i/24-.5)*span,side*(edge+3),height-6-89*sin(i*PI/24));
        for(let i=0;i<24;i++){
          a.beam(node(i),node(i+1),1.65,0xa1c7e5,.49);
          c.beam(node(i),node(i+1),1.69);
          const p=axis((i/24-.5)*span,side*edge,1);
          a.beam(p,node(i),.58,trim,.66);
          c.beam(p,node(i),.59);
        }
        for(const end of [-1,1]){
          const q=axis(end*span*.5,side*(edge+3),height-6),p=axis(end*span*.83,side*edge,1);
          a.beam(q,p,1.5,0xa1c7e5,.48);
          c.beam(q,p,1.6);
        }
      }
    }
  }
  // A graded approach at each end connects the high deck to the surface road.
  const approach = Math.min(361,Math.max(105,(y-5)*7.6));
  for(const end of [-1,1]) {
    const s0=end*length*.5,s1=s0+end*approach;
    const lip=axis(s1,0,0);
    const h0=.5,h1=Math.max(4.83,ctx.field.heightAt(lip[0],lip[2]))-y+.09;
    const outer=(v,h=0)=>axis(s1,v*end,h1+h);
    const inner=(v,h=0)=>axis(s0,v*end,h0+h);
    a.quad(inner(edge),outer(edge),outer(-edge),inner(-edge),deck);
    a.quad(inner(-edge,-2.7),outer(-edge,-2.7),outer(edge,-2.7),inner(edge,-2.7),column);
    for(const k of [-1,1]) {
      a.beam(inner(k*(edge-.55),-.63),outer(k*(edge-.55),-.63),1.65,trim,.36);
      a.beam(inner(k*edge,.54),outer(k*edge,.54),.34,k<0?cold:amber,1.33);
      a.beam(inner(k*.34,.04),outer(k*.34,.04),.33,trim,.27);
    }
    const pieces=Math.ceil(approach/24);
    for(let i=0;i<pieces;i++){
      const ratio=(i+.5)/pieces;
      const span = s0+(s1-s0)*ratio, rise=h0+(h1-h0)*ratio;
      const [px,py,pz]=axis(span,0,rise);
      c.box(px,py-4.26,pz,approach/pieces,width,py+2.26,angle);
      if(i%3===0){
        slab(span,0,rise-py*.5-1,6,py-2,7,column);
        c.box(px,-5,pz,6,7,py-2,angle);
      }
    }
  }
  a.finish(ctx.mapped&&bridge?{defines:{TAMSUI_DECK:1}}:undefined);
  const half=length*.5+approach;
  ctx.routes.push({x,y:y+1.52,z,length,angle,width,
    rx:Math.abs(cos(angle))*half+Math.abs(sin(angle))*edge,
    rz:Math.abs(sin(angle))*half+Math.abs(cos(angle))*edge
  });
}

// Small emissive car silhouettes and paired tail-lights, all moving in one draw.
export function traffic(ctx) {
  if (!ctx.routes.length) return;
  const {routes,mat,root} = ctx;
  const pos=[], dirs=[], lane=[], paint=[];
  for(const road of routes){
    const {x,y,z,length,angle,width}=road;
    for(const dir of [-1,1]){
      for(let j=0;j<length/72;j++){
        const d=(j%2===0 ? .14:.34)*width*dir;
        const u=(j*83.713+dir*29.7)/length+.5;
        const v=dir*(22+Math.sin(j*721)*6.5)/length;
        for(const end of [-1,1]) {
          for(const side of [-1,1]) {
            pos.push(x+(d+side*.92)*sin(angle)+2.2*end*dir*cos(angle), y,
              z+(d+side*.92)*cos(angle)-2.2*end*dir*sin(angle));
            dirs.push(length*cos(angle),-length*sin(angle));
            lane.push(u,v);
            if(end>0) paint.push(1,.83,.52);
            else paint.push(1,.04,.016);
          }
        }
      }
    }
  }
  const T=ctx.THREE;
  const g = new T.BufferGeometry();
  for (const [key,values,dim] of [['position',pos,3],['direction',dirs,2],['lane',lane,2],['paint',paint,3]]) {
    g.setAttribute(key,new T.Float32BufferAttribute(values,dim));
  }
  const m = mat.shader('Expressway lights',`
    #include <fog_pars_vertex>
    attribute vec2 direction, lane;
    attribute vec3 paint;
    uniform float clock;
    varying vec3 tint;
    varying float alpha;
    void main(){
      tint=paint;
      vec3 p=position;
      p.xz+=direction*(fract(lane.x+clock*lane.y)-.5);
      vec4 mvPosition=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mvPosition;
      gl_PointSize=clamp(1660./max(1.,-mvPosition.z),1.,12.);
      alpha=1.-smoothstep(1050.,3500.,-mvPosition.z);
      #include <fog_vertex>
    }`,`
    #include <fog_pars_fragment>
    varying vec3 tint;
    varying float alpha;
    void main(){
      vec2 q=gl_PointCoord-.5;
      gl_FragColor=vec4(tint*1.9,alpha*(1.-smoothstep(.02,.25,dot(q,q))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const lights=new T.Points(g,m);
  lights.name='Moving traffic';
  lights.frustumCulled=false;
  root.add(lights);
}
