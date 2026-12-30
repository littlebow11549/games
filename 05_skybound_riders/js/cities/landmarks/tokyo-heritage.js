const {PI,sin,cos,abs,max}=Math;
const ivory=0xf2e7ce,stone=0xada99f,red=0xcb361b,dark=0x4d221b;
const tile=0x405168,rim=0x6a7c8e,gold=0xf4b455,coal=0x262e39;
const sides=[-1,1];
const mix=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);

// A kawara roof has both a concave pitch and uplift at the hip ends. Build
// the gleaming ridge, the shadowed soffit and tiled courses as one shell.
function roof(lot,y,w,d,h,top,flare){
  const {a,c,low}=lot;
  const bottom=a.corners(0,y,0,w,d),ridge=a.corners(0,y+h,0,top,d*.045);
  const width=low?6:w>22?12:8,steps=low?3:5,r=w*.009;
  for(let k=0;k<4;k++){
    const l=(k+1)%4;
    const point=(u,v)=>{
      const start=mix(bottom[k],bottom[l],u),end=mix(ridge[k],ridge[l],u);
      const p=mix(start,end,v);
      p[1]=y+h*(.47*v+.53*v*v)+flare*(1-v)**2*abs(2*u-1)**3;
      return p;
    };
    for(let i=0;i<width;i++){
      const u=i/width,t=(i+1)/width;
      for(let j=0;j<steps;j++){
        const v=j/steps,b=(j+1)/steps;
        const p=point(u,v),q=point(t,v),s=point(t,b),z=point(u,b);
        a.quad(p,q,s,z,i%2?tile:0x47586e,.16);
        if(!i||(!low&&k%2===0))a.beam(p,z,i===0?r*.83:r*.24,rim,.23);
        if(j===0){
          const drop=v=>[v[0],v[1]-w*.023,v[2]];
          a.quad(drop(p),drop(q),q,p,dark,.17);
          a.beam(p,q,r*.85,rim,.28);
          a.beam(drop(p),drop(q),r*.55,ivory,.25);
          a.quad(drop(q),drop(p),[p[0]*.59,y-.047*w,p[2]*.59],[q[0]*.59,y-.047*w,q[2]*.59],red,.16);
        }
      }
    }
  }
  a.box(0,y+h-.02,0,top+w*.072,w*.029,d*.071,tile,.16);
  a.box(0,y+h+w*.014,0,top+w*.082,w*.009,d*.057,rim,.25);
  for(const s of sides){
    const x=s*(top*.5+w*.031);
    a.ring(x,y+h+.018*w,0,.024*w,.053*w,tile,.21,6,.012*w);
    a.orb(x,y+h+.043*w,0,w*.01,gold,.5,6);
  }
  for(let k=0;k<5;k++){
    const t=k/5;
    c.box(0,y-.022*w+h*t,0,w-(w-top)*t,d*(1-.955*t),y+h*(t+.23));
  }
}

function lantern({a,c},x,y,z,r){
  a.orb(x,y,z,r,0xe43a1b,.66,16,1.31*r);
  for(const s of sides){
    a.ring(x,y+s*1.16*r,z,r*.63,.29*r,coal,.27,12);
    a.ring(x,y+s*1.31*r,z,r*.6,.084*r,gold,.74,12);
  }
  for(let i=-4;i<=4;i++){
    const t=i*.231,w=Math.sqrt(1-t*t)*r;
    a.ring(x,y+1.31*r*t,z,w+.014,.024*r,0x9e2d1d,.18,16,w+.014,false);
  }
  c.disc(x,y-r*1.33,z,r,y+r*1.33);
}

export function kaminarimon(lot){
  const {a,c,solid,plinth}=lot;
  for(const s of sides){
    plinth(3.83,6.2,.47,stone,s*4.77);
    solid(s*4.69,.44,0,3.81,5.67,4.17,0x88372a,.18);
    for(const k of sides){
      a.box(s*4.69,3.25,k*2.1,3.08,4.66,.32,dark,.11);
      for(let i=-3;i<=3;i++)a.box(s*4.69+i*.39,3.51,k*2.33,.13,4.66,.16,red,.21);
      a.box(s*4.69,1.04,k*2.39,3.41,.31,.36,gold,.39);
      a.box(s*4.69,5.53,k*2.42,3.77,.52,.36,red,.23);
      for(const x of [2.91,6.74]){
        a.ring(s*x,3.27,k*2.66,.42,6.81,red,.18,10);
        a.ring(s*x,.48,k*2.66,.54,.81,coal,.19,10);
        a.ring(s*x,5.62,k*2.66,.49,.18,gold,.32,10);
        a.box(s*x,6.47,k*2.66,1.31,.51,1.61,dark,.21);
        c.disc(s*x,-.22,k*2.66,.43,6.75);
      }
    }
    a.box(0,5.87,s*2.7,14.3,.63,.63,red,.23);
    a.box(0,6.26,s*2.33,14.67,.22,.83,gold,.39);
  }
  solid(0,6.13,0,14.32,1.23,6.6,red,.16);
  for(let i=-7;i<=7;i++){
    a.box(i,6.85,0,.27,.28,9.72,red,.23);
    for(const s of sides)a.box(i,6.86,s*4.86,.28,.31,.09,ivory,.33);
  }
  a.ring(0,5.97,0,.19,.91,dark,.16,6);
  lantern(lot,0,3.96,0,1.39);
  roof(lot,7.46,17.4,12.41,3.47,9.36,.78);
}

export function sensoji(lot){
  const {a,c,solid,plinth,low}=lot;
  plinth(40.9,36,3.22,stone);
  for(let k=0;k<10;k++){
    solid(0,0,23.2-.61*k,21,.33*(k+1),.67,0xbeb9ae,.12);
  }
  solid(0,3.1,-1.2,31.43,9.01,28.6,dark,.14);
  for(const s of sides){
    for(let i=-4;i<=4;i++){
      a.box(i*3.43,8.21,-1.2+s*14.31,3.22,7.82,.16,0x92402c,.17);
      if(!low){
        for(let j=-2;j<=2;j++)a.box(i*3.43+.54*j,8.21,-1.2+s*14.4,.085,7.51,.14,0x642819,.14);
      }
    }
    for(let j=-5;j<=5;j++){
      const x=j*3.58;
      a.ring(x,7.7,s*16.29,.47,9.1,red,.21,8);
      a.ring(x,3.64,s*16.29,.61,.93,coal,.19,8);
      a.box(x,11.74,s*16.29,1.95,.62,1.94,red,.24);
      a.box(x,11.93,s*16.29,1.35,.33,4.18,ivory,.32);
      c.disc(x,3.21,s*16.29,.47,12.25);
    }
    for(let j=-4;j<=4;j++){
      const v=j*3.39;
      a.ring(s*17.85,7.7,v,.47,9.12,red,.2,8);
      a.box(s*17.88,11.71,v,3.31,.66,1.26,red,.18);
      c.disc(s*17.85,3.2,v,.47,12.26);
    }
    for(const h of [4.03,4.62]){
      a.box(s*15.7,h,17.91,9.15,.25,.36,red,.26);
      a.box(s*20,h,0,.36,.25,36,red,.26);
      a.box(0,h,-17.91,40,.25,.36,red,.26);
    }
    a.box(0,10.89,s*16.4,38,.91,1.29,red,.21);
    a.box(0,11.17,s*16.45,38,.09,1.49,gold,.43);
    a.box(s*18.44,10.89,0,1.29,.91,35,red,.21);
    a.box(s*18.44,11.17,0,1.49,.09,35,gold,.43);
  }
  lantern(lot,0,8.54,16.49,1.54);
  solid(0,12,0,38,1.47,36,red,.19);
  solid(0,13.2,0,26,3.95,24,ivory,.16);
  roof(lot,13.76,48.41,47.48,13.12,23.58,2.65);
}

export function palace(lot){
  const {a,c,solid,plinth}=lot;
  plinth(15.67,15.3,1.82,0x737780);
  const foot=a.corners(0,1.4,0,15.71,15.31);
  a.shell(foot,a.corners(0,3.2,0,12.87,12.76),0x797b7d,.14);
  c.box(0,1.61,0,14.42,14.32,3.2);
  for(let k=0;k<3;k++){
    const y=3.13+k*3.44,w=12.43-k*2.02;
    solid(0,y,0,w,3.49,w-.27,ivory,.19);
    for(const s of sides){
      for(let i=-2;i<=2;i++){
        a.box(i*w*.176,y+1.25,s*(w*.5-.11),.54,.92,.13,coal,.17);
        a.box(s*w*.5,y+1.25,i*w*.176,.13,.92,.54,coal,.17);
      }
    }
    roof(lot,y+2.73,w+3.69,w+3.21,k===2?2.23:1.91,w*.57,.65);
  }
}

// The two octagonal roofs follow the two separate components of OSM
// relation 4856159. Their axis is offset from the station's bounding box.
export function station({a,c,solid,plinth,low}){
  const brick=0xac533b,deep=0x6a3028,trim=0xead8b7,copper=0x47656f;
  const dx=-19.9,dz=-8.86,angle=-.0764;
  const at=(u,y,v)=>[dx+u*cos(angle)+v*sin(angle),y,dz-u*sin(angle)+v*cos(angle)];
  const shape=(u,y,v,w,d)=>a.corners(...at(u,y,v),w,d,angle);
  const block=(x,y,z,w,h,d,paint,light=.14)=>a.box(...at(x,y,z),w,h,d,paint,light,angle);
  const panel=(x,y,s,w,h,d,color)=>{
    const v=s*(11.36+d);
    a.quad(at(x-s*w*.5,y-h*.5,v),at(x+s*w*.5,y-h*.5,v),
      at(x+s*w*.5,y+h*.5,v),at(x-s*w*.5,y+h*.5,v),color,.17);
  };
  solid(...at(0,-1.6,0),268,20.6,22.61,brick,.14,angle);
  a.shell(shape(0,19,0,269,24),shape(0,22,0,266,10),copper,.16);
  c.box(...at(0,19,0),268,20,22,angle);
  for(const h of [1.72,7,12.2,17.7,19])block(0,h,0,268.5,h===19?1.08:.52,23.5,trim);
  for(const side of sides){
    const count=low?42:62;
    for(let i=0;i<=count;i++){
      const x=(i/count-.5)*264,z=side*11.35;
      for(const y of [4.43,9.7,14.98]){
        panel(x,y,side,2.06,3.48,.077,i%9===0?0xafa48d:i%3===0?0x5d717b:coal);
        if(!low){
          panel(x,y-1.76,side,2.69,.29,.17,ivory);
          panel(x,y,side,.16,3.29,.14,trim);
        }
      }
      if(i%3===0){
        block(x+1.78,9.7,z,.63,17.96,.5,trim);
        block(x+1.78,18.16,z,1.17,.86,.77,ivory);
      }
    }
  }
  for(const side of sides){
    const u=99*side;
    const [x,,z]=at(u,0,0);
    plinth(33,33,1.22,stone,x,z);
    const oct=(h,r)=>a.wheel(x,h,z,r,8,angle+PI/8);
    a.shell(oct(1,19.15),oct(23,19.15),brick,.19);
    a.shell(oct(23,19.54),oct(27,13.56),copper,.16);
    a.shell(oct(27,13.56),oct(28,11),copper,.16);
    a.orb(x,28,z,10.61,copper,.19,16,6.22);
    c.disc(x,0,z,18.21,24);
    c.disc(x,24,z,14.62,28);
    c.disc(x,28,z,9.73,35);
    for(const h of [1.86,7,12.2,18,22.81])a.shell(oct(h-.38,19.6),oct(h+.38,19.6),trim,.16,false);
    for(let j=0;j<8;j++){
      const k=(j+1)%8,b=oct(1,19.2),t=oct(22.4,19.2);
      a.beam(b[j],t[j],.94,trim,.21);
      for(const f of [.24,.5,.76]){
        const p=mix(b[j],b[k],f);
        const theta=angle+(j+1)*PI/4;
        for(const y of [4.33,9.68,15.11,20.38]){
          a.box(p[0],y,p[2],2.33,y>18?2.4:3.16,.39,coal,.13,theta);
        }
      }
      a.beam(oct(23,19.6)[j],oct(27,13.85)[j],.48,rim,.25);
      const theta=angle+j*PI/4;
      const arc=v=>[x+10.75*sin(theta)*cos(v),28+6.46*sin(v),z+10.75*cos(theta)*cos(v)];
      for(let j=0;j<5;j++)a.beam(arc(j*PI/10),arc((j+1)*PI/10),.29,0x719191,.21);
    }
    a.ring(x,34.5,z,1.72,1.33,copper,.26,8,1.11);
    solid(...at(u,0,23),36,9,13,deep,.13,angle);
    block(u,9.14,23,37,1.21,14.6,copper,.18);
    for(let j=-3;j<=3;j++){
      block(u+j*4.77,4.71,29.62,3.11,6.57,.45,coal);
      block(u+j*4.77+2,4.71,29.8,.73,8.36,.83,trim);
    }
  }
  // The shorter south return follows the oblique end of relation 4856156.
  const phi=.629;
  solid(130,-1.5,-13.3,56.4,20.2,15.8,brick,.16,phi);
  a.box(130,19.1,-13.3,57.1,1.04,16.82,trim,.21,phi);
  a.shell(a.corners(130,19.52,-13.3,57.1,16.84,phi),
    a.corners(130,22,-13.3,53.21,7.6,phi),copper,.23);
  c.box(130,19,-13.3,55.65,14,22,phi);
  for(let j=-6;j<=6;j++){
    const u=j*4.13;
    for(const s of sides){
      const v=s*7.91,x=130+u*cos(phi)+v*sin(phi),z=-13.3-u*sin(phi)+v*cos(phi);
      a.box(x,9.84,z,2.11,13.6,.23,coal,.21,phi);
      a.box(x+1.61*cos(phi),10,z-1.61*sin(phi),.42,17.4,.46,trim,.21,phi);
    }
  }
  for(const h of [2,7,12,17.4])a.box(130,h,-13.3,56.9,.61,16.27,trim,.24,phi);
  // Low porte-cochère and the central triangular frontispiece.
  solid(...at(0,0,12),18.36,19.21,9.12,brick,.16,angle);
  a.tri(at(-9.22,19,16.68),at(9.22,19,16.68),at(0,24.62,16.68),brick,.17);
  for(const s of sides){
    a.beam(at(9.98*s,18.95,16.9),at(0,24.68,16.9),.51,trim,.24);
    block(6.95*s,10,16.65,.87,18.82,.93,trim);
    block(4.39*s,11,16.67,2.81,7.67,.43,coal);
  }
  block(0,18.93,16.68,19.28,.81,.84,trim);
  block(0,8.4,19.67,19,1.17,8.15,copper);
  block(0,10.61,16.66,3.47,8.13,.47,coal);
  c.box(...at(0,0,17.68),19.13,11.96,9.17,angle);
  for(let i=-3;i<=3;i++){
    a.ring(...at(i*2.89,3.96,22.6),.43,7.91,ivory,.21,8);
  }
}
