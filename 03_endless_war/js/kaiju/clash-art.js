// One transparent strip below the orb field. A battle owns its canvas and
// clock; hiding/pausing the battle therefore stops the bolts without a RAF.
export function clashPainter(canvas) {
  const c = canvas.getContext('2d');
  if (!c) return () => {};
  const tau = Math.PI*2, sin = Math.sin, cos = Math.cos;
  const sides = [
    { from:234, dir:1, edge:'#ff690e', ray:'#ffbb38', core:'#fff6bd' },
    { from:622, dir:-1, edge:'#c32164', ray:'#ff5286', core:'#ffe4fa' },
  ];
  c.setTransform(1.5,0,0,1.5,0,0);
  c.lineCap = c.lineJoin = 'round';
  c.globalCompositeOperation = 'screen';
  function shine(x,y,w,h,tint,alpha) {
    c.save();
    c.translate(x,y); c.scale(w,h);
    const glow = c.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,tint);
    glow.addColorStop(.32,tint+'85');
    glow.addColorStop(1,tint+'00');
    c.globalAlpha = alpha; c.fillStyle = glow;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function ink(width,color,alpha) {
    c.strokeStyle=color; c.lineWidth=width; c.globalAlpha=alpha; c.stroke();
  }
  // Displace midpoints in progressively smaller bands. The fine forks
  // connect to actual points of the main channel, never to a floating end.
  function arc(x,y,X,Y,rough,seed,depth) {
    if (!depth) { c.lineTo(X,Y); return; }
    const bx=(x+X)*.5+rough*.36*cos(seed*3.41);
    const by=(y+Y)*.5+rough*sin(seed*2.43);
    arc(x,y,bx,by,rough*.59,seed*2+1,depth-1);
    arc(bx,by,X,Y,rough*.59,seed*2+2,depth-1);
  }

  // One pressure lane per fighter. Branches die down at either end,
  // while the bright centre widens towards the clash and needles to a point.
  function conductor(x,y,X,Y,seed,t,edge,ray,core) {
    const span=X-x;
    function thread(band,width) {
      c.beginPath();
      for (const pass of [1,-1]) {
        for(let i=0;i<=36;i++) {
          const u=pass>0 ? i/36 : 1-i/36;
          const envelope=sin(u*Math.PI);
          const wave=sin(seed+u*30-t*17)+.54*sin(seed*3.7+u*49-t*12);
          const weave=band ? band*(6.1*sin(u*19-t*14+band*.45)+3.8*wave) : 1.2*wave;
          const weight=width*envelope*(.61+u+.18*wave);
          const v=y+(Y-y)*u+weave*envelope+pass*weight;
          c.lineTo(x+span*u,v);
        }
      }
      c.closePath();
    }
    thread(0,10); c.fillStyle=edge; c.globalAlpha=.42; c.fill();
    thread(0,4.5); c.fillStyle=ray; c.globalAlpha=.87; c.fill();
    thread(0,1.64); c.fillStyle='#fffdfa'; c.globalAlpha=1; c.fill();
    for (const band of [-1.4,-.76,.8,1.48]) {
      thread(band,.91);
      c.fillStyle=core; c.globalAlpha=.93; c.fill(); ink(1.4,ray,.39);
    }
  }

  function surge(x,y,X,Y,edge,ray,core,phase,force) {
    const dx=X-x;
    // A travelling flare fans into a broad pressure front. Hollow rims,
    // mid-tones and a white lance retain colour even against a bright sky.
    for(const sign of [-1,1]){
      const r=sign*(15+force*27);
      const wash=c.createLinearGradient(x,y,X,Y);
      wash.addColorStop(0,edge+'22'); wash.addColorStop(.33,edge+'a0');
      wash.addColorStop(.82,ray); wash.addColorStop(1,core);
      c.beginPath(); c.moveTo(x,y);
      c.quadraticCurveTo(x+dx*.44,y+r*.25,X,Y+r);
      c.quadraticCurveTo(X-dx*.09,Y+r*.5,X,Y);
      c.fillStyle=wash; c.globalAlpha=.43+force*.33; c.fill();
      ink(1.7,ray,.55+force*.32);
      for(let j=0;j<3;j++) {
        const q=(phase*2+j/3)%1, u=.08+q*.91;
        const tail=Math.max(0,u-.49);
        const h=r*(.63+.12*j);
        c.beginPath();
        c.moveTo(x+dx*tail,y+(Y-y)*tail+h*tail*tail);
        c.quadraticCurveTo(x+dx*(u+tail)*.5,Y+h*u*tail,
          x+dx*u,y+(Y-y)*u+h*u*u);
        c.lineTo(x+dx*u-dx*.12,Y+h*u*u*.48);
        c.fillStyle=core; c.globalAlpha=.9*sin(q*Math.PI); c.fill();
      }
      c.beginPath(); c.moveTo(x,y);
      c.quadraticCurveTo(x+dx*.7,y+r*.09,X,Y+r*.4);
      c.lineTo(X,Y); c.fillStyle=core; c.globalAlpha=.62+force*.32; c.fill();
      ink(2,'#fffbed',.72);
    }
  }
  function detonate(X,Y,phase) {
    const u=(phase-.32)/.64;
    if(u<0 || u>1) return;
    const flash=Math.max(0,1-Math.abs(u-.14)*3.4);
    const r=12+85*(1-(1-u)**2);
    c.beginPath(); c.ellipse(X,Y,r*.85,r,0,0,tau);
    ink(10*(1-u)+.1,'#ff9749',.33*(1-u));
    ink(2.8*(1-u)+.1,'#fffdf1',.94*(1-u));
    if(!flash)return;
    shine(X,Y,65*flash,65*flash,'#fff9bf',.95*flash);
    for(const angle of [-.81,.81]) {
      c.save(); c.translate(X,Y); c.rotate(angle);
      const d=45+flash*58;
      c.beginPath(); c.moveTo(-d,0); c.lineTo(0,-7); c.lineTo(d,0); c.lineTo(0,7);
      c.fillStyle='#fffdee'; c.globalAlpha=flash; c.fill();
      ink(3,'#ffcc7a',flash*.87);
      c.restore();
    }
  }

  let lastFrame=-1, lastScore=-1, front=422;
  return function paint(balance,ms,still) {
    const frame=still ? 0 : Math.floor(ms/40);
    if (frame===lastFrame && balance===lastScore) return;
    const dest=422+(balance-.5)*215;
    const snap=still || frame<=lastFrame || lastFrame<0;
    front=snap ? dest : front+(dest-front)*(1-Math.pow(.57,frame-lastFrame));
    lastFrame=frame; lastScore=balance;
    const t=frame*.04, knot=Math.floor(frame/3), X=front, Y=121+(still ? 0 : 4*sin(t*9));
    const pulse=still ? .5 : .5+.5*sin(t*11);
    const phase=still ? .18 : (frame%30)/30;
    const force=still ? .44 : phase<.4 ? phase/.4 : (1-phase)/.6;
    c.clearRect(0,0,844,240);
    for (const {from,dir,edge,ray,core} of sides) {
      const span=X-from, dist=Math.abs(span), A=Y+dir*7;
      shine((X+from)*.5,Y,dist*.75,35,edge,.83);
      surge(from,A,X,Y,edge,ray,core,phase,force);
      conductor(from,A,X,Y,dir*.93,t,edge,ray,core);
      shine(from,A,38,26,ray,.47);
      // Two curved leading edges fold into the collision, with small
      // travelling streaks to give the current a discernible direction.
      for (const sign of [-1,1]) {
        const bow=sign*(19+5*sin(t*7+dir+sign));
        c.beginPath(); c.moveTo(from,A);
        c.bezierCurveTo(from+span*.38,A+bow*1.9,X-span*.25,Y-bow*.33,X,Y);
        c.bezierCurveTo(X-span*.2,Y-bow*.17,from+span*.4,A+bow*1.34,from,A);
        c.fillStyle=edge; c.globalAlpha=.31; c.fill(); ink(.9,ray,.6);
        for(let i=0;i<4;i++) {
          const u=(t*1.65+i*.25+dir*.11+1)%1;
          const x=from+span*u,y=A+(Y-A)*u+bow*(.94+.29*i)*sin(Math.PI*u);
          c.beginPath(); c.moveTo(x,y); c.lineTo(x-span*.07,y-bow*.22*cos(Math.PI*u));
          ink(i%2 ? .9 : 1.65,core,.76*sin(Math.PI*u));
        }
      }
      const seed=dir*17+knot*3, bx=from+span*.48, by=Y+8*sin(seed);
      c.beginPath(); c.moveTo(from,A);
      arc(from,A,bx,by,11,seed,4); arc(bx,by,X,Y,13,seed+29,4);
      ink(10,edge,.15); ink(4,ray,.44); ink(1.48,core,.94);
      c.beginPath();
      for(const sign of [-1,1]) {
        const q=sign*dir, fx=bx+span*q*.21, fy=by+sign*(17+8*sin(seed+q));
        c.moveTo(bx,by); arc(bx,by,fx,fy,7,seed+q,3);
        arc(fx,fy,fx+span*q*.18,fy+sign*9,6,seed+q+11,3);
        c.moveTo(fx,fy); arc(fx,fy,fx+dir*16,fy+sign*15,5,seed-q,2);
        c.moveTo(X,Y); arc(X,Y,X-span*.35,Y+sign*14,10,seed+q*7,4);
      }
      ink(3.3,edge,.38); ink(1,core,.83);
      // A concave front on each side of the pressure point.
      c.beginPath();
      for(const s of [-1,1]) {
        c.moveTo(X,Y);
        c.quadraticCurveTo(X-dir*4,Y+s*32,X-dir*(36+8*pulse),Y+s*52);
        c.quadraticCurveTo(X-dir*5,Y+s*25,X-dir*7,Y+s*3);
      }
      c.fillStyle=ray; c.globalAlpha=.79; c.fill();
      ink(1.1,core,.84);
      shine(X-dir*17,Y,29,48,edge,.68);
    }
    shine(X,Y,49,49,'#ffc073',.85);
    shine(X,Y,9+3*pulse,86,'#ffdca3',.9);
    shine(X,Y,86,3,'#fff4e7',.95);
    shine(X,Y,18,23,'#ffffff',1);
    c.beginPath(); c.ellipse(X,Y,4.3+1.4*pulse,9+3*pulse,0,0,tau);
    c.globalAlpha=1; c.fillStyle='#fffce9'; c.fill();
    if (still) return;
    detonate(X,Y,phase);
    // A few crossed, tapering shards eject diagonally from the white core.
    for(let i=0;i<4;i++){
      const u=(t*1.33+i*.613)%1, dx=i%2?1:-1, dy=i<2?1:-1;
      const x=X+dx*(11+u*63),y=Y+dy*(12+u*64);
      const long=15*(1-u);
      c.fillStyle=i%2 ? '#fff2cf' : '#ffe1ff'; c.globalAlpha=1-u;
      c.beginPath();
      c.moveTo(x+long*dx,y+long*dy); c.lineTo(x-dx,y+dy);
      c.lineTo(x-long*dx,y-long*dy); c.lineTo(x+dx,y-dy);
      c.moveTo(x-long*dx*.42,y+long*dy*.42); c.lineTo(x+dx,y+dy);
      c.lineTo(x+long*dx*.42,y-long*dy*.42); c.lineTo(x-dx,y-dy);
      c.fill();
    }
    for(let i=0;i<20;i++) {
      const u=(t*1.74+i*.618)%1, a=i*2.4+.3*sin(i*9);
      const dx=cos(a)*73,dy=sin(a)*87, start=.1+u*.89;
      c.beginPath(); c.moveTo(X+dx*start,Y+dy*start);
      c.lineTo(X+dx*(start-.12),Y+dy*(start-.12));
      ink(i%3 ? 1 : 1.9,i%2 ? '#ffb85b' : '#fff4d9',1-u);
    }
  };
}
