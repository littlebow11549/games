import {roadHalfWidth} from './road-layout.js?v=20261231-road1';
// World-space walkways and upright illustrations for the nine outer districts.
// The survey camera (provided by scene.js) projects road height, width and depth.
const decks = {
  'broken-ferry': {sky:['#254259','#8fa69d','#dbb885'], ground:['#698c91','#285467'], deck:['#8d6954','#a98163','#92735a'], edge:'#614d41', trim:'#c7ae82'},
  'copper-mine': {sky:['#241c28','#794339','#db8650'], ground:['#a0583b','#523537'], deck:['#99684c','#97634d','#a7724f'], edge:'#5a3a34', trim:'#d9a76a'},
  'echo-well': {sky:['#191b36','#4b456c','#9391a4'], ground:['#504766','#201d39'], deck:['#6d6683','#78718c','#656079'], edge:'#3d3854', trim:'#a4a0bf'},
  'star-observatory': {sky:['#102938','#28545b','#bea87e'], ground:['#527169','#233f47'], deck:['#b0b39f','#bdc0ac','#c9c8b0'], edge:'#70796b', trim:'#e3c991'}
};
const TAU=Math.PI*2;
function poly(c,p,color,edge,width=1){
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
}
function line(c,p,col,lw=1){
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=lw;c.stroke();
}
function oval(c,x,y,a,b,fill,edge,width=1,rot=0){
  c.beginPath();c.ellipse(x,y,Math.max(.02,a),Math.max(.02,b),rot,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
const noise=(n,k=0)=>{let f=Math.sin(n*87.1+k*134.7)*63174.25;return f-Math.floor(f);};
function wash(c,w,top,bottom,y1,y2){
  const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,y1,w,y2-y1);
}
function sails(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  poly(c,[[-1.6,0],[1.7,-.09],[1.18,.24],[-1.03,.32]],'#50473e');
  line(c,[[-.15,0],[-.15,-2.7]],'#685c48',.07);
  poly(c,[[-.23,-2.48],[-.31,-.65],[-.65,-.69],[-.82,-.51],[-1.32,-.67]],'#dbbf92','#796e5c',.025);
  poly(c,[[.01,-2.19],[1.29,-.59],[.91,-.69],[.77,-.52],[.59,-1.17],[.52,-.62],[.41,-.45],[.08,-.58]],'#bb9272');
  line(c,[[.02,-2.4],[.76,-1.91],[.07,-2.02]],'#d18c64',.08);c.restore();
}
function orb(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);line(c,[[0,.2],[0,-1.6]],'#71745e',.12);
  oval(c,0,-2.1,.85,.87,null,'#bca372',.1);
  oval(c,0,-2.1,1.04,.34,null,'#f1cc87',.085,-.72);
  oval(c,0,-2.1,.39,1.02,null,'#829a89',.08,-.46);
  oval(c,0,-2.1,.22,.22,'#f1d597');c.restore();
}
function vista(c,w,h,id,t){
  wash(c,w,t.sky[0],t.sky[1],0,h*.27);wash(c,w,t.sky[1],t.sky[2],h*.27,h*.4);
  if(id==='broken-ferry'){
    for(let j=0;j<3;j++){let pts=[[0,h*.4]];for(let i=0;i<=25;i++)pts.push([i*w/25,h*(.245+.025*j+.04*Math.sin(i*.64+j)+noise(i,j)*.026)]);pts.push([w,h*.4]);poly(c,pts,['#788b86','#697f7f','#567579'][j]);}
    sails(c,w*.78,h*.33,Math.min(w,h)*.067);sails(c,w*.18,h*.34,Math.min(w,h)*.035);
  }else if(id==='copper-mine'||id==='echo-well'){
    const mine=id==='copper-mine';
    for(let side of [0,1]){
      c.save();if(side){c.translate(w,0);c.scale(-1,1);}
      for(let j=0;j<6;j++){
        const x=w*(.48-j*.057), protrude=w*(.058+.023*Math.sin(j*1.3+side));
        poly(c,[[0,0],[x,0],[x-protrude,h*.094],[x+protrude*.21,h*.22],[x-protrude*.68,h*.35],[x-protrude*.2,h*.41],[0,h*.41]],(mine?['#88503d','#754238','#663d39','#553637','#483137','#352934']:['#514b6b','#463e60','#3d395a','#353251','#2d2b48','#25273f'])[j]);
        line(c,[[x-.018*w,h*.028],[x-protrude*.78,h*.092],[x-.031*w,h*.18]],mine?'#b5724c':'#6b638b',1.3);
      }
      if(!mine){for(let q=0;q<5;q++){let x=w*(.04+q*.046),y=h*(.12+noise(q,side)*.20);line(c,[[x,-3],[x+2,y*.5],[x,y]],'#aaa1c3',.8);oval(c,x,y,2.5,5,'#96b5d2');}}
      c.restore();
    }
  }else{
    for(let i=0;i<49;i++)oval(c,noise(i)*w,noise(i,2)*h*.25,.7+(i%9===0),.9,'#f3deaf');
    line(c,[[w*.09,h*.15],[w*.18,h*.095],[w*.28,h*.16],[w*.34,h*.084]],'#a0b7a96b',1);
    orb(c,w*.76,h*.3,Math.min(w,h)*.071);
    for(let i=0;i<8;i++){let x=w*i/7;poly(c,[[x-3,h*.32],[x-2,h*.27],[x,h*.245],[x+2,h*.27],[x+3,h*.32]],'#3b5d5d');}
  }
}
function prop(c,id,x,y,s,n){
  c.save();c.translate(x,y);c.scale(s,s);
  if(id==='broken-ferry'){
    if(n%5===0){
      c.rotate(n%2?.19:-.23);sails(c,0,.36,n%2?.88:1.19);
      if(n%2)line(c,[[1.08,-.04],[1.56,-.35],[1.64,-.51]],'#6f5b48',.12);
    }else if(n%4===0){
      poly(c,[[-.23,.02],[-.34,-.58],[-.19,-.48],[-.17,-.87],[-.05,-.61],[.06,-.71],[.16,.04]],'#655443');
      line(c,[[.10,-.43],[.48,-.19],[.82,.04]],'#c6af87',.045);
    }
    else{poly(c,[[-.15,0],[-.14,-1.31],[.1,-1.42],[.16,.04]],'#574c43','#403d38',.045);for(let k=0;k<3;k++)line(c,[[-.17,-.86-k*.09],[.16,-.94-k*.09]],'#c8ac82',.065);}
  }else if(id==='copper-mine'){
    if(n%4===0){poly(c,[[-1.4,-1.07],[1.18,-1.07],[.81,-.18],[-.94,-.18]],'#505758','#302f33',.075);poly(c,[[-1.23,-1.08],[-.82,-1.5],[-.38,-1.39],[.10,-1.65],[.7,-1.4],[1,-1.09]],'#a96a4a');for(let i of [-.67,.62])oval(c,i,-.1,.24,.24,'#2d3435','#848775',.046);}
    else{poly(c,[[-.63,0],[-.38,-.84],[0,-1.37],[.47,-.61],[.8,0]],'#865449','#4f3636',.055);line(c,[[-.35,-.33],[.12,-.72],[.31,-.61]],'#df9453',.13);}
  }else if(id==='echo-well'){
    line(c,[[-.16,0],[-.17,-1.55],[.04,-2.26],[.49,-2.4]],'#554961',.15);line(c,[[.48,-2.4],[.45,-1.05]],'#b6a6c1',.055);
    oval(c,.45,-1,.27,.42,'#a9b9ca','#685674',.045);
    for(let k=0;k<3;k++)line(c,[[.25,-1.18+k*.12],[.64,-1.06+k*.12]],'#e1dae2',.04);
  }else if(n%3===0){
    c.rotate((n%5-2)*.065);
    if(n%4===0){
      line(c,[[0,0],[-.15,-1.15]],'#778875',.14);
      c.beginPath();c.ellipse(-.12,-1.5,.71,.36,-.63,.3,5.2);
      c.strokeStyle='#c9ad78';c.lineWidth=.1;c.stroke();
    }else orb(c,0,0,.69+(n%4)*.11);
  }
  else{poly(c,[[-.32,0],[-.26,-1.38],[0,-2],[.26,-1.38],[.33,0]],'#9caa98','#657b71',.06);line(c,[[0,-1.78],[.03,-.69]],'#e2c68b',.08);}
  c.restore();
}
export function drawDistrict(c,w,h,id,travel,point){
  if (outerLandscapes[id]) return drawOuterDistrict(c,w,h,id,travel,point);
  const t=decks[id];vista(c,w,h,id,t);wash(c,w,t.ground[0],t.ground[1],h*.315,h);
  const ferry=id==='broken-ferry',mine=id==='copper-mine',well=id==='echo-well';
  if(ferry){for(let i=0;i<125;i++){const y=.32+.68*noise(i,2),x=w*noise(i,7);line(c,[[x,h*y],[x+w*(.01+.04*(y-.3)),h*y-.3]],'#c0d0ba62',.6+(y-.3));}}
  if(mine||well){
    // A pair of cut walls rises directly from the ground on either side.
    // Carved strata, mineral veins and hanging filaments share the same projection.
    const step=3.8,lo=Math.floor((travel-7)/step),hi=Math.floor((travel+70)/step);
    for(let n=hi;n>=lo;n--)for(const side of [-1,1]){
      function cross(i){
        const gap=9+noise(i,side)*2.5,z=i*step;
        const foot=point(side*gap,z),top=point(side*(gap+1.9),z);
        top[1]-=top[2]*(4.2+noise(i,side+5)*2.9);
        return [foot,top];
      }
      const [a,b]=cross(n),[d,e]=cross(n+1);
      if(Math.min(a[0],b[0],d[0],e[0])>w+5||Math.max(a[0],b[0],d[0],e[0])< -5)continue;
      const mat=mine?['#845440','#905b43','#704737']:['#544b6b','#4c4567','#605574'];
      poly(c,[a,d,e,b],mat[Math.floor(noise(n,side+3)*3)]);
      for(let j=1;j<=3;j++){
        const k=j*.23, lerp=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
        line(c,[lerp(a,b,k),lerp(lerp(a,d,.42),lerp(b,e,.42),k+.02),lerp(d,e,k)],mine?'#c17f566c':'#8b7a9c75',Math.max(.55,a[2]*.045));
      }
    }
  }
  const unit=ferry?.9:mine?1.25:1.64, near=Math.floor((travel-7)/unit),far=Math.floor((travel+68)/unit);
  for(let n=far;n>=near;n--){
    const z=n*unit, zz=z+unit,half=roadHalfWidth(id);
    const a=point(-half,z),b=point(half,z),d=point(-half,zz),e=point(half,zz);
    if(Math.min(a[1],b[1],d[1],e[1])>h+10)continue;
    poly(c,[a,b,e,d],t.deck[Math.floor(noise(n,5)*3)],t.deck[n%3<0?0:n%3],.65);
    line(c,[a,b],t.edge,Math.max(.55,a[2]*(ferry?.062:.046)));
    if(ferry){
      const dx=noise(n,4)*4-2;
      line(c,[point(dx-1,z+.31),point(dx,z+.34),point(dx+.63,z+.30)],'#5f504147',Math.max(.5,a[2]*.035));
    }else if(mine){
      for(let dir of [-1,1]){line(c,[point(dir*1.46,z),point(dir*1.46,zz)],'#4b4441',Math.max(.65,a[2]*.14));line(c,[point(dir*1.48,z),point(dir*1.48,zz)],'#bdae90',Math.max(.5,a[2]*.044));}
    }else{
      line(c,[point(n%2?.72:-.77,z),point(n%2?.72:-.77,zz)],t.edge,.7);
      for(let dir of [-1,1])line(c,[point(dir*(half-.55),z),point(dir*(half-.55),zz)],well?'#9287a7':'#b29561',Math.max(.65,a[2]*.07));
      if(!well&&n%5===0){const p=point(0,z+.6);oval(c,p[0],p[1],p[2]*.52,p[2]*.17,null,'#947f58',Math.max(.6,p[2]*.05));}
    }
    if(n%2===0){
      const xo=noise(n,10)*5.5-2.75;
      if(ferry){
        const k=point(xo,z+.58);oval(c,k[0],k[1],k[2]*.19,k[2]*.038,null,'#715a4970',Math.max(.45,k[2]*.022));
        for(let d of [-1,1]){const pin=point(d*(half-.6),z+.2);oval(c,pin[0],pin[1],pin[2]*.045,pin[2]*.022,'#594c44');}
      }else if(mine){
        for(let d of [-1,1]){line(c,[point(d*1.54,z+.2),point(d*1.92,z+.2)],'#4e4039',Math.max(1,a[2]*.14));}
        line(c,[point(xo,z+.56),point(xo+.24,z+.54),point(xo+.38,z+.59)],'#c4956d',Math.max(.55,a[2]*.035));
      }else{
        line(c,[point(xo,z+.47),point(xo+.25,z+.61),point(xo+.17,z+.85)],well?'#534d65':'#939984',Math.max(.5,a[2]*.022));
      }
    }
    if(n%3===0)for(let side of [-1,1]){
      const ix=Math.abs(n)+(side<0?3:0);
      let x=side*(ferry?(ix%5===0?half+2.8:half+.25):half+1.15);const p=point(x,z);
      if(p[0]>-p[2]*3&&p[0]<w+p[2]*3){
        prop(c,id,p[0],p[1],p[2],ix);
        if(mine&&ix%4===2){
          const k=p[2];poly(c,[[p[0]-k*.28,p[1]],[p[0]-k*.18,p[1]-k*2.75],[p[0]+k*.16,p[1]-k*2.72],[p[0]+k*.22,p[1]]],'#604636');
          line(c,[[p[0],p[1]-k*1.7],[p[0]+side*k*.85,p[1]-k*2.78]],'#886243',k*.13);
          line(c,[[p[0]-k*.42,p[1]-k*2.7],[p[0]+side*k*1.22,p[1]-k*2.74]],'#775238',k*.22);
          oval(c,p[0]-side*k*.33,p[1]-k*2.23,k*.12,k*.18,'#edbd6f','#66533e',.8);
        }else if(well&&ix%4===0){
          const k=p[2];line(c,[[p[0]+k*.44,p[1]-k*2.4],[p[0]+side*k*1.6,p[1]-k*3.1],[p[0]+side*k*3.1,p[1]-k*5.5]],'#b5a2bf',Math.max(.6,k*.041));
        }
      }
    }
  }
}
export function districtFoe(c,id,elite,name,time,wind){
  if (outerLandscapes[id]) return drawOuterFoe(c,id,elite,name,time,wind);
  const pulse=Math.sin(time*3), eye=wind?'#ffb276':'#eee2ad', ink='#353a43';
  oval(c,0,0,elite?19:11,3,'#172a355c');
  c.translate(0,-1+pulse);
  if(id==='broken-ferry'){
    if(!elite&&name?.includes('鷺')){
      line(c,[[-3,0],[-2,-12],[0,-14],[3,-11],[5,-1]],'#a9936a',1.3);
      poly(c,[[-12,-14],[-2,-24],[5,-26],[7,-35],[12,-36],[15,-33],[9,-32],[7,-19],[1,-13]],'#d6d2b5',ink);
      poly(c,[[-11,-14],[0,-23],[4,-21],[-4,-15]],'#74949b');line(c,[[13,-34],[21,-33]],'#c59b61',1.4);
    }else if(!elite){
      line(c,[[-18,-4],[-10,-12],[1,-8],[9,-18],[10,-24]],ink,7);
      line(c,[[-18,-4],[-10,-12],[1,-8],[9,-18],[10,-24]],'#64857c',5);
      oval(c,11,-25,4,3,'#8eaa8d');oval(c,13,-26,1,1,eye);
    }else{
      line(c,[[0,-16],[5,-27],[1,-35],[6,-43],[13,-46]],'#527e84',2.2);
      for(let side of [-1,1]){
        poly(c,[[0,-25],[side*12,-22],[side*31,-31-pulse*3],[side*25,-19],[side*13,-9],[side*6,-9],[0,-12]],'#506e80',ink,1.05);
        line(c,[[side*3,-21],[side*11,-17],[side*24,-25]],'#c6b798',1.45);
      }
      poly(c,[[-6,-19],[0,-27],[6,-19],[4,-12],[0,-6],[-4,-12]],'#a78e65',ink);
      for(let side of [-1,1])oval(c,side*3.8,-18,1.3,1,eye);
      oval(c,0,-8,3.2,3,'#d5ad69',ink,.7);
    }
  }else if(id==='copper-mine'){
    const brass='#b58050', dark='#65504a';
    if(!elite&&name?.includes('偶')){
      poly(c,[[-8,-1],[-6,-12],[-11,-23],[-5,-30],[3,-32],[9,-24],[5,-14],[10,-2],[5,0],[0,-8],[-3,0]],dark,ink,1);
      poly(c,[[-7,-24],[0,-28],[6,-23],[0,-17]],brass);oval(c,0,-24,2.3,1.2,eye);return;
    }
    for(let side of [-1,1])for(let i=0;i<3;i++)line(c,[[side*5,-9-i*4],[side*(12+i),-12-i*4],[side*(16+i),-4-i*3]],dark,1.9);
    if(elite){
      line(c,[[0,-19],[9,-28],[11,-37],[5,-42],[-3,-39]],ink,6);
      line(c,[[0,-19],[9,-28],[11,-37],[5,-42],[-3,-39]],brass,4);
      poly(c,[[-3,-42],[-9,-37],[-6,-30],[0,-39]],'#e7b86e',ink,.7);
      for(let side of [-1,1]){line(c,[[side*7,-14],[side*17,-21],[side*20,-19]],brass,4);poly(c,[[side*15,-20],[side*21,-26],[side*21,-21],[side*25,-23],[side*22,-16],[side*16,-16]],brass,ink,.85);}
    }
    oval(c,0,-13,elite?10:8,elite?13:10,dark,ink,1);
    for(let i=0;i<3;i++)poly(c,[[-7,-20+i*5],[0,-24+i*5],[7,-20+i*5],[6,-17+i*5],[0,-19+i*5],[-6,-17+i*5]],brass,ink,.7);
    oval(c,-3,-5,1.4,1.1,eye);oval(c,3,-5,1.4,1.1,eye);
  }else if(id==='echo-well'){
    if(elite||name?.includes('蛾'))for(let side of [-1,1]){
      poly(c,[[0,-18],[side*22,-34],[side*20,-20],[side*14,-12],[side*18,-5],[side*7,-7],[0,-14]],'#8a7bba',ink,.95);
      oval(c,side*12,-22,2.8,5, '#bfb8d3',null,1,side*.57);
      line(c,[[side*4,-26],[side*7,-34],[side*12,-37]],'#e0d4c0',1.2);
    }
    oval(c,0,-18,elite?8:6,elite?16:10,'#d5ccd1',ink,1);
    for(let i=0;i<4;i++)line(c,[[-5,-26+i*4],[1,-23+i*4],[5,-24+i*4]],'#9885b3',1.7);
    oval(c,0,-26,3.7,2.5,eye);
    if(wind)for(let i=0;i<2;i++)oval(c,0,-18,11+i*7+2*pulse,19+i*4,null,'#d5c7f6',1);
  }else{
    const r=elite?13:8.5; c.translate(0,-19);
    if(!elite&&name?.includes('遊靈'))poly(c,[[0,-14],[7,-6],[5,4],[9,14],[0,10],[-7,13],[-5,4],[-8,-5]],'#9ebdb7',ink,1);
    else{oval(c,0,0,r,r,'#49777b','#d3b774',1.8);oval(c,0,0,r*.45,r*.98,null,'#b2b69e',1.1,.3);}
    oval(c,0,0,r*1.52,r*.36,null,'#e6cb8f',2,-.55+Math.sin(time*.9)*.07);
    if(elite){oval(c,0,0,r*.37,r*1.52,null,'#abc8b8',1.7,-.59);for(let i=0;i<4;i++){let a=i*TAU/4+.4;poly(c,[[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a+.1)*r*1.4,Math.sin(a+.1)*r*1.4],[Math.cos(a+.28)*r,Math.sin(a+.28)*r]],'#ceb57d');}}
    oval(c,0,0,r*.27,r*.27,eye);
  }
}

// The outer route uses the same projected path as the first five districts.
// Its horizon silhouettes, roadside objects and enemy poses identify each stop.
const outerLandscapes = {
  'glass-marsh': {sky:['#314c59','#adcbc2'], floor:['#789d94','#39575d'], path:['#8b9383','#939b86'], line:'#455d5c', light:'#bddbc7'},
  'ember-kiln': {sky:['#4d3842','#eca26b'], floor:['#a6674c','#593c39'], path:['#9c7058','#ac7b5d'], line:'#664639', light:'#ffb86b'},
  'wind-viaduct': {sky:['#375268','#b5d3cb'], floor:['#a8bdc2','#526b83'], path:['#877364','#99826e'], line:'#504859', light:'#e3d9bd'},
  'moon-belfry': {sky:['#27253d','#8886a9'], floor:['#77728c','#423e58'], path:['#81798c','#948898'], line:'#4b465f', light:'#ded2ed'},
  'dawn-gate': {sky:['#49364f','#ecc88c'], floor:['#a08785','#655467'], path:['#b59b80','#c3a78a'], line:'#715d60', light:'#ffe2a4'}
};
function outerVista(c,w,h,id,t) {
  wash(c,w,t.sky[0],t.sky[1],0,h*.40);
  const unit=Math.min(w,h);
  const isMarsh=id==='glass-marsh', isKiln=id==='ember-kiln';
  const isBridge=id==='wind-viaduct', isBelfry=id==='moon-belfry';
  if(isBelfry || id==='dawn-gate'){
    const x=w*(isBelfry?.68:.56), y=h*.19, radius=unit*(isBelfry?.080:.099);
    oval(c,x,y,radius,radius,t.light);
    if(isBelfry) oval(c,x+radius*.48,y-radius*.19,radius*.91,radius*.91,'#686683');
    else for(let i=0;i<9;i++){
      const a=(i+1)*Math.PI/10;
      line(c,[[x+Math.cos(a)*radius*1.2,y-Math.sin(a)*radius*1.2],
        [x+Math.cos(a)*radius*1.56,y-Math.sin(a)*radius*1.56]],'#e8bd857d',1.1);
    }
  }
  for(let layer=0;layer<2;layer++){
    const shape=[[0,h*.40]];
    for(let i=0;i<=28;i++){
      const y=.27+layer*.037+Math.sin(i*.75+layer)*.024+noise(i,layer)*.040;
      shape.push([w*i/28,h*y]);
    }
    shape.push([w,h*.40]);poly(c,shape,layer?t.floor[1]:t.floor[0]);
  }
  if(isMarsh){
    for(let i=0;i<15;i++){
      const x=w*noise(i,2), y=h*(.295+noise(i,3)*.06), size=unit*(.018+noise(i,4)*.035);
      line(c,[[x,y],[x-2,y-size]],t.line,size*.09);
      oval(c,x-2,y-size,size*.095,size*.22,t.line);
    }
  }else if(isKiln){
    for(const [x,y,s] of [[.17,.33,.10],[.76,.32,.18],[.93,.31,.11]]){
      const k=unit*s;
      poly(c,[[w*x-k,h*y],[w*x-k*.67,h*y-k*.62],[w*x-k*.31,h*y-k*.86],[w*x+k*.39,h*y-k*.84],[w*x+k*.85,h*y-k*.40],[w*x+k,h*y]],'#734940');
      c.fillStyle='#6c4945';c.fillRect(w*x+k*.20,h*y-k*1.29,k*.18,k*.67);
      oval(c,w*x,h*y-.02*k,k*.28,k*.4,'#472f37');
      oval(c,w*x,h*y-.01*k,k*.19,k*.23,'#ea9665');
      for(let n=0;n<4;n++)oval(c,w*x+k*(.25+n*.16),h*y-k*(1.4+n*.19),k*(.14+n*.04),k*.15,'#a1807882');
    }
  }else if(isBridge){
    for(const x of [.12,.85]) {
      const py=h*.30,k=unit*.19;
      poly(c,[[w*x-k*.82,py],[w*x-k*.21,py-k],[w*x+k*.60,py]],'#657f8b');
      poly(c,[[w*x-k*.43,py-k*.67],[w*x-k*.21,py-k],[w*x+k*.10,py-k*.61],[w*x-k*.17,py-k*.71]],'#d8e4d8');
    }
    for(let i=0;i<5;i++){const x=w*noise(i,11),y=h*(.09+.18*noise(i,12));line(c,[[x,y],[x+w*.06,y-3],[x+w*.12,y-2]],'#e0e5d580',1.1);}
  }else if(isBelfry){
    for(const [x,s] of [[.14,.16],[.27,.085],[.82,.12],[.94,.19]]){
      const k=unit*s,y=h*.34;
      c.fillStyle='#4e4b64';c.fillRect(w*x-k*.26,y-k,k*.52,k);
      poly(c,[[w*x-k*.39,y-k],[w*x,y-k*1.6],[w*x+k*.39,y-k]],'#39394e');
      oval(c,w*x,y-k*.69,k*.11,k*.20,'#b6a9c9');
      line(c,[[w*x-k*.27,y-k*.44],[w*x+k*.27,y-k*.44]],'#b5a2ae',1);
    }
  }else{
    const y=h*.345,k=unit*.17;
    for(const x of [.28,.71]){
      c.fillStyle='#6c5763';c.fillRect(w*x-k*.18,y-k*1.23,k*.36,k*1.23);
      poly(c,[[w*x-k*.27,y-k*1.23],[w*x-k*.16,y-k*1.36],[w*x+k*.16,y-k*1.36],[w*x+k*.27,y-k*1.23]],'#c79870');
      line(c,[[w*x,y-k*1.1],[w*x,y-k*.1]],t.light,1.4);
    }
    line(c,[[w*.28,y-k*1.15],[w*.49,y-k*1.06],[w*.71,y-k*1.15]],'#8d6d64',k*.12);
  }
}
function outerMarker(c,id,x,y,s,n,t) {
  c.save();c.translate(x,y);c.scale(s,s);
  switch(id){
    case 'glass-marsh':
      for(let j=0;j<4;j++){
        const a=j*.23-.4, tip=-1.0-noise(n,j)*.85;
        poly(c,[[0,.02],[a-.10,-.5],[a*2.7,tip],[a+.09,-.59]],j%2?'#798f73':'#48675d');
        if(j%2===0)oval(c,a*2.7,tip,.07,.24,'#b3ad83',null,1,a*.4);
      }break;
    case 'ember-kiln':
      poly(c,[[-.65,0],[-.70,-.52],[-.46,-1.10],[.36,-1.18],[.73,-.58],[.67,0]],'#78503f','#543d3b',.05);
      c.fillStyle='#68463f';c.fillRect(.17,-1.56,.22,.48);
      oval(c,0,-.32,.32,.36,'#48333d');oval(c,0,-.24,.21,.24,t.light);break;
    case 'wind-viaduct':
      line(c,[[0,.08],[0,-1.35]],'#595460',.17);
      line(c,[[-.13,-1.12],[.14,-1.07]],t.light,.09);
      poly(c,[[0,-1.31],[.81,-1.06],[.41,-.91],[0,-1.04]],n%2?'#c29774':'#8899a0');break;
    case 'moon-belfry':
      line(c,[[-.54,0],[-.54,-1.48],[0,-1.88],[.54,-1.48],[.54,0]],'#4a435b',.18);
      line(c,[[0,-1.70],[0,-1.36]],'#cfb0a0',.06);
      poly(c,[[0,-1.43],[-.22,-1.23],[-.28,-.79],[.29,-.79],[.18,-1.27]],'#a69abc','#463f56',.045);
      oval(c,0,-.72,.09,.12,t.light);break;
    case 'dawn-gate':
      poly(c,[[-.47,.05],[-.43,-1.58],[0,-1.99],[.39,-1.59],[.43,.05]],'#75636d','#554753',.055);
      poly(c,[[0,-1.82],[.13,-1.54],[0,-1.28],[-.13,-1.54]],t.light);
      line(c,[[0,-1.16],[0,-.22]],'#caa982',.06);break;
  }
  c.restore();
}
function routeSurfaceDetail(c,id,point,n,z,step,t) {
  const drift=noise(n,31)*4.8-2.4;
  const p=point(drift,z+step*.41), scale=p[2], subtle=t.line+'82';
  if(id==='wind-viaduct'){
    line(c,[point(drift-1.2,z+.34),point(drift-.38,z+.30),point(drift+.53,z+.36)],subtle,Math.max(.55,scale*.033));
    if(n%3===0)oval(c,p[0],p[1],scale*.19,scale*.045,null,t.line,Math.max(.5,scale*.028));
  }else if(id==='glass-marsh'){
    if(n%3===0){
      oval(c,p[0],p[1],scale*.53,scale*.09,'#7b9390');
      line(c,[[p[0]-scale*.28,p[1]],[p[0]+scale*.20,p[1]]],'#d1dbc4',Math.max(.55,scale*.025));
    }
  }else{
    line(c,[point(drift-.55,z+.43),point(drift-.27,z+.51),point(drift-.14,z+.65),point(drift+.08,z+.64)],subtle,Math.max(.55,scale*.031));
    if(id==='ember-kiln' && n%3===0){
      line(c,[point(3.12,z),point(2.87,z+.46),point(3.30,z+1.02),point(3.15,z+step)],'#d59b6e',Math.max(.65,scale*.055));
    }
    if(n%4!==0 || id==='ember-kiln')return;
    const seal=point(0,z+.81), r=seal[2]*.43;
    if(id==='dawn-gate'){
      poly(c,[[seal[0],seal[1]-r*.32],[seal[0]+r*.27,seal[1]-r*.08],[seal[0]+r,seal[1]],[seal[0]+r*.27,seal[1]+r*.08],[seal[0],seal[1]+r*.32],[seal[0]-r*.27,seal[1]+r*.08],[seal[0]-r,seal[1]],[seal[0]-r*.27,seal[1]-r*.08]],'#c5ad87','#8f7a6a',Math.max(.55,scale*.025));
    }else{
      oval(c,seal[0],seal[1],r,r*.25,null,'#b5a5b8',Math.max(.6,scale*.04));
      line(c,[[seal[0]-r*.78,seal[1]],[seal[0]+r*.39,seal[1]]],subtle,Math.max(.5,scale*.027));
    }
  }
}
function drawOuterDistrict(c,w,h,id,travel,point) {
  const t=outerLandscapes[id], bridge=id==='wind-viaduct', marsh=id==='glass-marsh';
  outerVista(c,w,h,id,t);
  wash(c,w,t.floor[0],t.floor[1],h*.345,h);
  if(marsh||bridge)for(let i=0;i<48;i++){
    const x=w*noise(i,6),y=h*(.35+.64*noise(i,7));
    if(marsh)line(c,[[x,y],[x+w*(.025+noise(i,3)*.050),y+.4]],'#d1e4c55e',1.1);
    else oval(c,x,y,w*(.025+noise(i,1)*.065),h*.011,'#c4d3cf65');
  }
  const step=bridge?1.12:1.75,near=Math.floor((travel-7)/step),far=Math.floor((travel+67)/step);
  for(let n=far;n>=near;n--){
    const z=n*step,zz=z+step,half=roadHalfWidth(id);
    const a=point(-half,z),b=point(half,z),d=point(-half,zz),e=point(half,zz);
    if(Math.min(a[1],b[1],d[1],e[1])>h+8)continue;
    poly(c,[a,b,e,d],t.path[Math.abs(n)%2]);
    if(marsh){
      if(n%2===0)line(c,[point(-half,z+.3),point(-2,z+.35),point(-1,z+.33)],'#c1c8a5',Math.max(.65,a[2]*.04));
      if(n%3===0)line(c,[point(.8,z+.7),point(2.9,z+.76)],'#677c72',Math.max(.6,a[2]*.03));
    }else{
      line(c,[a,b],t.line,Math.max(.65,a[2]*(bridge?.065:.040)));
      if(!bridge)line(c,[point(n%2?-1.35:1.1,z),point(n%2?-1.35:1.1,zz)],t.line,.8);
    }
    routeSurfaceDetail(c,id,point,n,z,step,t);
    for(const side of [-1,1]){
      if(bridge){
        const height=(i)=>1.21-.32*Math.sin((i%4+4)%4*Math.PI/4);
        const first=point(side*(half+.15),z),last=point(side*(half+.15),zz);
        line(c,[[first[0],first[1]-first[2]*height(n)],[last[0],last[1]-last[2]*height(n+1)]],t.line,Math.max(1,first[2]*.075));
      }else if(id==='dawn-gate'||id==='moon-belfry'){
        line(c,[point(side*(half-.55),z),point(side*(half-.55),zz)],id==='dawn-gate'?'#d6bb84':'#b9a9bc',Math.max(.65,a[2]*.065));
      }
      if(n%(bridge?4:3)!==0)continue;
      const p=point(side*(bridge?half+.17:half+.9+noise(n,side)),z);
      if(p[0]>-p[2]*2 && p[0]<w+p[2]*2)outerMarker(c,id,p[0],p[1],p[2],n,t);
    }
  }
}
function drawOuterFoe(c,id,elite,name,time,wind) {
  const t=outerLandscapes[id], ink='#392f42', eye=wind?'#fff0bd':t.light;
  const pulse=Math.sin(time*2.8);
  oval(c,0,0,elite?19:10,3,'#29203866');
  c.translate(0,-1+pulse*.65);
  if(!elite){
    if(name==='蘆影水蛇'){
      line(c,[[-15,-2],[-8,-8],[-1,-5],[5,-12],[4,-19]],ink,5);
      line(c,[[-15,-2],[-8,-8],[-1,-5],[5,-12],[4,-19]],'#749d83',3.1);
      oval(c,5,-19,4,2.8,'#a6b992',ink,.8);oval(c,7,-20,.8,.8,eye);
    }else if(name==='銀背沼蛙'){
      for(const side of [-1,1])line(c,[[side*4,-7],[side*11,-4],[side*8,-1],[side*14,-1]],ink,2.4);
      oval(c,0,-7,9,6,'#819c82',ink);for(const side of [-1,1])oval(c,side*5,-12,2,2.4,eye,ink,.7);
    }else if(name==='灰釉陶犬'||name==='鉤索山羊'||name==='金紋門獅'){
      const goat=name==='鉤索山羊',lion=name==='金紋門獅';
      poly(c,[[-14,-16],[-9,-12],[3,-14],[7,-21],[14,-20],[17,-16],[12,-14],[10,-7],[10,-1],[6,-1],[5,-8],[-5,-7],[-8,-1],[-11,-1],[-10,-11]],t.floor[0],ink,1.2);
      if(goat)line(c,[[10,-20],[7,-27],[3,-28],[4,-24]],'#d4c3a4',1.8);
      if(lion){oval(c,8,-16,5,7,'#ba9568',ink);poly(c,[[8,-20],[13,-22],[16,-18],[13,-15],[8,-16]],'#c8aa85',ink,.6);}
      if(!goat&&!lion)line(c,[[-6,-11],[-3,-9],[0,-12],[3,-11]],'#e99b64',1.3);
      oval(c,13,-18,.8,.8,eye);
    }else if(name==='火芯窯蟹'){
      for(const side of [-1,1]){
        for(let i=0;i<3;i++)line(c,[[side*4,-8-i*2],[side*(9+i*1.2),-9-i],[side*(13+i),-3-i]],ink,1.6);
        poly(c,[[side*4,-10],[side*12,-20],[side*12,-15],[side*16,-18],[side*14,-11],[side*7,-7]],'#a86d4d',ink,.8);
      }
      oval(c,0,-8,7,5,'#a77551',ink);oval(c,0,-9,2.6,2,eye);
    }else if(name==='纜風翼蜥'||name==='垂索鐘蝠'||name==='月階石梟'){
      const owl=name==='月階石梟',bat=name==='垂索鐘蝠';
      for(const side of [-1,1]){
        poly(c,[[0,-12],[side*(owl?8:12),-22],[side*(owl?13:20),-24-pulse],[side*12,-15],[side*10,-17],[side*7,-9],[side*4,-11]],t.floor[0],ink);
      }
      oval(c,0,-14,owl?6:4,owl?9:6,t.path[0],ink);
      if(bat)poly(c,[[-4,-17],[-5,-24],[-1,-20],[2,-20],[5,-24],[4,-17]],t.path[0],ink);
      for(const side of [-1,1])oval(c,side*2.2,-17,1.1,1.1,eye);
      if(!owl&&!bat)line(c,[[0,-10],[-6,-5],[-13,-7]],t.line,2);
    }else{
      poly(c,[[-5,-1],[-5,-13],[-9,-18],[-6,-24],[1,-28],[8,-21],[9,-14],[4,-11],[5,-1],[1,-1],[0,-8],[-1,-1]],'#957d86',ink);
      oval(c,0,-19,5.2,5.2,null,'#e1bf84',1.5);
      line(c,[[7,-4],[10,-27]],'#d5af76',1.7);
    }
    return;
  }
  if(id==='glass-marsh'){
    line(c,[[-5,-19],[-7,-2],[-13,-1]],ink,2.3);line(c,[[0,-19],[5,-10],[11,-11]],ink,2.1);
    poly(c,[[-20,-22],[-8,-27],[4,-28],[7,-34],[1,-40],[2,-46],[8,-49],[13,-46],[12,-43],[7,-45],[5,-42],[12,-35],[8,-24],[0,-19],[-12,-18]],'#d4ddc2',ink,1);
    poly(c,[[-22,-23],[-6,-28],[3,-26],[-5,-20],[-16,-20]],'#759d90',ink,.8);
    poly(c,[[11,-46],[26,-44],[12,-43]],'#d9b377',ink,.65);oval(c,9,-46,1,1,eye);
    for(let i=0;i<3;i++)line(c,[[4+i,-47],[1-i*2,-50-i]],'#c0d2ac',1.1);
  }else if(id==='ember-kiln'){
    for(const side of [-1,1]){
      poly(c,[[side*4,-13],[side*12,-13],[side*14,-1],[side*5,-1]],'#65504c',ink,1.2);
      poly(c,[[side*12,-28],[side*19,-29],[side*24,-11],[side*18,-8],[side*12,-18]],'#96614c',ink,1.1);
      poly(c,[[side*3,-30],[side*4,-42],[side*10,-41],[side*10,-28]],'#7f5a51',ink,1);
    }
    poly(c,[[-14,-29],[-8,-34],[9,-34],[15,-27],[13,-11],[7,-7],[-10,-8],[-15,-14]],'#b67858',ink,1.4);
    oval(c,0,-21,6.5,7.5,'#513844',ink,.9);
    poly(c,[[0,-28],[3,-21],[1,-17],[5,-19],[2,-14],[-3,-15],[-4,-20]],eye);
    line(c,[[-10,-26],[-5,-24],[-7,-20]],'#e4b17a',1);
  }else if(id==='wind-viaduct'){
    const flap=wind?-4:pulse*1.6;
    for(const side of [-1,1]){
      poly(c,[[0,-19],[side*9,-24],[side*30,-33+flap],[side*26,-23],[side*18,-21],[side*22,-19],[side*9,-15],[side*4,-12]],'#738f9f',ink,1.2);
      line(c,[[side*6,-19],[side*13,-21],[side*24,-28+flap]],'#c9d4bc',1.45);
    }
    poly(c,[[-5,-19],[-2,-26],[2,-27],[7,-23],[5,-20],[2,-20],[5,-12],[-2,-8],[-5,-13]],'#b4b7a2',ink,1);
    poly(c,[[3,-25],[10,-24],[7,-20],[6,-23]],'#e0bb78',ink,.65);oval(c,2,-24,.85,.85,eye);
    line(c,[[0,-10],[-3,-5],[1,-1],[-1,2]],'#ad9a75',1.3);
  }else if(id==='moon-belfry'){
    line(c,[[0,-47],[0,-39]],'#d6bad0',1.6);oval(c,0,-37,4.7,4,null,'#c4afca',1.7);
    poly(c,[[-17,-10],[-12,-16],[-10,-30],[-5,-35],[5,-35],[11,-29],[13,-16],[18,-10]],'#9587aa',ink,1.4);
    oval(c,0,-10,17,4.5,'#4b415d',ink,1.05);
    line(c,[[0,-13],[pulse,-6]],'#c8aad2',1.7);oval(c,pulse,-5,3.3,3.8,'#e2c5a2',ink,.8);
    line(c,[[-8,-25],[-3,-22],[0,-19],[3,-22],[8,-25]],eye,1.6);
    if(wind)for(const side of [-1,1])for(let i=0;i<2;i++)line(c,[[side*(17+i*4),-29],[side*(20+i*5),-22],[side*(17+i*4),-16]],'#e8d5fa',1.1);
  }else{
    for(const side of [-1,1]){
      poly(c,[[side*3,-18],[side*11,-20],[side*12,-2],[side*4,-1]],'#816e79',ink,1.2);
      poly(c,[[side*5,-33],[side*12,-38],[side*17,-32],[side*16,-18],[side*11,-14],[side*10,-25],[side*5,-27]],'#ad9075',ink,1.1);
    }
    poly(c,[[-10,-29],[-7,-34],[6,-34],[11,-29],[8,-17],[0,-12],[-8,-18]],'#967b78',ink,1.15);
    oval(c,0,-37,7,7,'#655065','#ecc284',1.7);
    poly(c,[[0,-42],[1.7,-38],[5,-37],[1.7,-35.5],[0,-32],[-1.5,-36],[-4,-37],[-1.5,-38]],eye);
    line(c,[[17,-1],[17,-46]],'#e1bd85',1.8);
    poly(c,[[17,-51],[20,-43],[17,-39],[14,-43]],'#f2dca8',ink,.7);
  }
}
