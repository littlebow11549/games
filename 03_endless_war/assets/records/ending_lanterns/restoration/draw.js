// 720x1280 at 25 fps. Deterministic, render each frame by its presentation time.
async function init(){
 const imgs=await Promise.all(['abyss','true','endless_war_cg23_divine-bifang','kunlun-empty','endless_war_cg22_gods-descend','endless_war_cg24_order-restored'].map(async n=>{let i=new Image();i.src='EW-DOT-True/scenes/'+n+'.png';await i.decode();return i}))
 const [abyss,demon,bird,hall,gods,city]=imgs
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;document.body.append(canvas)
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),{sin,cos,PI,sqrt,pow,abs,exp}=Math,T=2*PI
 const clamp=v=>Math.max(0,Math.min(1,v)),e=(a,b,v)=>{let k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
 let seed=117;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const drops=Array.from({length:1200},()=>Array.from({length:7},random))
 const bg=(im,light=1)=>{ctx.globalAlpha=1;ctx.fillStyle='#030912';ctx.fillRect(0,0,720,1280);ctx.globalAlpha=light;let k=Math.max(720/im.width,1280/im.height);ctx.drawImage(im,360-im.width*k/2,640-im.height*k/2,im.width*k,im.height*k);ctx.globalAlpha=1}
 function glow(x,y,r,col,a=1,sy=1){
  if(a<=0||r<=0)return
  ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(x,y);ctx.scale(1,sy);ctx.globalAlpha=clamp(a)
  let grad=ctx.createRadialGradient(0,0,0,0,0,r);grad.addColorStop(0,'#fffbe9');grad.addColorStop(.16,col);grad.addColorStop(.48,col+'55');grad.addColorStop(1,col+'00');ctx.fillStyle=grad;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
 }
 function flare(x,y,r,k=1,col='#ff9223'){
   glow(x,y,r,col,k*.65);glow(x,y,r*1.7,col,k,.038);glow(x,y,r*.016,'#ffffdd',k*.94,45);glow(x,y,r*.23,'#fff4a4',k)
 }
 function stroke(points,color,w,opacity=1){
   ctx.globalAlpha=clamp(opacity);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();for(let [x,y] of points)ctx.lineTo(x,y);ctx.stroke();ctx.globalAlpha=1
 }
 function stream(time,start,end,color,width,turns=1){
   ctx.save();ctx.globalCompositeOperation='screen'
   for(let j=0;j<6;j++){
    let q=clamp(time-j*.024),points=[]
    for(let l=0;l<=60;l++){
     let p=Math.max(0,q-.6+l*.01),k=sin(PI*p)
     points.push([start[0]+(end[0]-start[0])*p+sin(p*T*turns+j*.44+time*2)*k*width,start[1]+(end[1]-start[1])*p+k*9*sin(6*p+j)])
    }
    let a=e(0,.10,q)*(1-e(.98,1.31,time))
    stroke(points,color,j?2:13,.3*a);stroke(points,j?color:'#fffce1',j?.85:3,a)
    if(!j)flare(...points.at(-1),67,a,color)
   }ctx.restore()
 }
 function sparks(t,num=160,dir=-1){
   ctx.save();ctx.globalCompositeOperation='screen'
   for(let i=0;i<num;i++){
    let [a,b,d,h,k]=drops[i],x=a*810+sin(t*d*2+h*20)*24-42,y=((b*1440+dir*t*(35+d*95))%1440+1440)%1440-80
    ctx.globalAlpha=.4+.36*cos(7*t*h+k*T);ctx.fillStyle=i%3?'#ffcb78':'#c4faff';ctx.fillRect(x,y,1+3*d,1+5*d)
    if(i%19===0)glow(x,y,9+d*11,'#ffa540',.55)
   }ctx.restore()
 }
 const layer=document.createElement('canvas');layer.width=layer.height=720
 const c=layer.getContext('2d',{willReadFrequently:true})
 c.drawImage(demon,0,0,720,720)
 const rgba=c.getImageData(0,0,720,720),original=rgba.data.slice(),field=new Float32Array(720*720)
 for(let y=0;y<720;y++)for(let x=0;x<720;x++){
   let r=Math.hypot(x-357,(y-337)*.95)
   field[y*720+x]=.99-r/430+.067*sin(x/19+sin(y/18)*1.9)+.043*sin(y/11+x/32)+.022*cos(x/4+y/7)+.034*random()
 }
 function dissolve(t){
   let u=(t-4.1)/4.8
   if(t<4.1)ctx.drawImage(demon,0,158,720,720)
   else if(t<9.7){
    for(let i=0,j=0;i<field.length;i++,j+=4){
     if(!original[j+3])continue
     let d=field[i]-u,k=clamp(1-abs(d)*11)
     rgba.data[j+3]=original[j+3]*clamp(d*45)
     for(let l=0;l<3;l++)rgba.data[j+l]=original[j+l]+k*[240,180,79][l]
    }
    c.putImageData(rgba,0,0);ctx.drawImage(layer,0,158)
   }
   ctx.save();ctx.globalCompositeOperation='screen'
   for(let i=0;i<drops.length;i++){
     let [a,b,d,h,k,m]=drops[i],x=a*720|0,y=b*720|0,dt=(u-field[y*720+x])*4.8
     if(dt<0||dt>2.4||original[(y*720+x)*4+3]<50)continue
     let tx=x+(x-360)*dt*(.22+h*.5)+sin(dt*6+b*9)*dt*28,ty=y+158-dt*(60+d*120)-84*dt*dt
     let s=(1+m*6)*(1-dt/2.4);ctx.save();ctx.translate(tx,ty);ctx.rotate(k*T+dt*5);ctx.fillStyle=i%2?'#ff9545':'#fff5c9';ctx.fillRect(-s,-s*.3,2*s,.6*s);ctx.restore()
     if(i%7===0)glow(tx,ty,5+s*3,'#ff5424',.75)
   }
   ctx.restore()
 }
 const colors=['#42caff','#ffb743','#ff5612','#38ffc6','#fff8bf','#ad74ff']
 function core(t){
   let u=e(20.2,24.55,t),r=e(24.4,27,t),spin=.5+r*(t-24)*.85
   const x=360,y=401
   glow(x,y,340,'#1d9dff',u*.77)
   let faces=[]
   const project=([a,b,d])=>[x+850*a/(850+d),y+850*b/(850+d)]
   const vertex=(i,h)=>[121*cos(i*T/8+spin),h,121*sin(i*T/8+spin)]
   for(let i=0;i<8;i++)for(let side of [-1,1]){
    const p=[vertex(i,0),vertex(i+1,0),[0,side*185,0]]
    let [a,b,d,h]=drops[i*2+(side+1)/2],f=1-e(20.3+a,23.05+1.4*b,t)
    let dx=cos(T*d)*390*f,dy=sin(T*d)*315*f,ang=f*(h*8+t-20)
    let pts=p.map(([X,Y,Z])=>[dx+X*cos(ang)-Y*sin(ang),dy+X*sin(ang)+Y*cos(ang),Z+f*(a-.5)*600])
    faces.push({points:pts.map(project),z:pts[0][2]+pts[1][2],i,side})
   }
   faces.sort((a,b)=>b.z-a.z)
   for(let {points,z,i,side} of faces){
    ctx.save();ctx.globalAlpha=e(20,20.7,t)*.82;ctx.beginPath();for(let p of points)ctx.lineTo(...p);ctx.closePath()
    let g=ctx.createLinearGradient(...points[0],...points[2])
    let l=.5+.5*cos(spin*2+i*T/8+side)
    g.addColorStop(0,'#ffffff');g.addColorStop(.08,l>.65?'#fff8ab':'#24addb');g.addColorStop(.52,'hsl('+(188+32*l)+',85%,'+(31+38*l)+'%)');g.addColorStop(1,'#fece6e')
    ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#fff2bf';ctx.lineWidth=1.7;ctx.stroke()
    stroke([points[0],points[2]],'#fffcca',3,.54);ctx.restore()
   }
   ctx.save();ctx.globalCompositeOperation='screen'
   for(let j=0;j<3;j++){
    let theta=(j-1)*.44+.1*sin(t*1.4+j),rad=178+j*33,angle=r*(t-24)*(1.4-j*.33)+T*j/3
    function pt(a,R){let X=R*cos(a),Y=R*sin(a)*.28;return project([cos(theta)*X-sin(theta)*Y,sin(theta)*X+cos(theta)*Y,R*sin(a)*.91])}
    let k=e(21+j*.57,24.6,t)
    for(let i=0;i<72*k;i++){
      let a=i*T/72-angle
      let opacity=.54-.38*sin(a)
      stroke([pt(a,rad),pt(a+T/72,rad)],'#ffb73e',2.8,opacity)
      stroke([pt(a,rad+6),pt(a+T/72,rad+6)],'#ffeac0',.9,opacity)
      stroke([pt(a,rad+8),pt(a,rad+(i%6?11:21))],'#ffe6ad',i%6?1.2:3,opacity)
      if(i%18===0)flare(...pt(a,rad),34,opacity)
    }
   }ctx.restore()
   flare(x,y,107+sin(t*5)*20,u)
   let beat=exp(-(((t-24.6)*3)**2))+exp(-(((t-25.12)*3)**2))+exp(-(((t-25.7)*2)**2))
   glow(x,y,15+beat*15,'#ffd084',u*.86,35);glow(x,688,280,'#ff9724',u*.88,.18)
   flare(x,y,460,beat*.82);glow(x,y,660,'#ffcf70',.48*r)
   for(let j=0;j<3;j++){
     let s=e(24.55+j*.53,26.1+j*.6,t)
     if(s>0&&s<1){ctx.save();ctx.beginPath();ctx.ellipse(360,688,540*s,146*s,0,0,T);ctx.strokeStyle='rgba(255,236,142,'+(1-s)+')';ctx.lineWidth=4;ctx.stroke();ctx.restore()}
   }
 }
 return t=>{
  if(t<2.45){
   bg(bird);sparks(t,360)
   for(let j=0;j<4;j++)stream(t*.61-j*.14,[60+200*j,1210],[368,496],'#ff8722',97)
   flare(368,496,185,t*.48)
  }else if(t<10){
   bg(abyss,.68);glow(360,570,470,'#e94105',1-e(5,9,t))
   dissolve(t);sparks(t,195)
   if(t<5){
    for(let j=0;j<5;j++)stream((t-2.55)*.84-j*.045,[326+34*j,1420],[354,481],'#ff8521',68+j*10)
    let k=e(3.37,3.84,t)*(1-e(4.25,5,t))
    glow(354,501,47,'#ff8c23',k,27);flare(354,501,430,k)
   }
   glow(357,502,205,'#ffa425',e(7,8.25,t)*(1-e(8.25,9.44,t)))
  }else if(t<15){
   bg(hall,.68)
   for(let j=0;j<6;j++){
    let f=(t-10-j*.106)/3.55
    let p=[[43,990],[161,1002],[302,993],[432,988],[546,986],[665,984]][j]
    glow(...p,132,colors[j],1-e(.05,.97,f));stream(f,p,[360,-112],colors[j],122)
   }sparks(t,210)
  }else if(t<20){
   bg(gods)
   for(let j=0;j<6;j++)stream((t-14.88-j*.13)*.42,[45+125*j,1310],[360,144],colors[j],95)
   for(let j=0;j<5;j++)stream((t-17.3)*.41,[360,138],[360,1360],'#ffa724',96+j*17)
   flare(360,147,220,e(15,17,t));sparks(t,150,1)
  }else if(t<28.6){
   bg(hall,.51+.49*e(20.4,25.5,t))
   core(t);sparks(t,200)
  }else{
   bg(city);sparks(t,125,1)
   glow(380,623,570,'#ffad49',.32)
  }
  for(let a of [2.45,3.86,10,15,20,28.6]){
   let k=1-e(0,a===3.86?.52:.35,abs(t-a))
   if(k){ctx.fillStyle='rgba(255,240,208,'+(.87*k)+')';ctx.fillRect(0,0,720,1280)}
  }
  if(t>29.55){ctx.fillStyle='rgba(5,10,19,'+e(29.55,30,t)+')';ctx.fillRect(0,0,720,1280)}
  return canvas.toDataURL('image/png').split(',')[1]
 }
}
