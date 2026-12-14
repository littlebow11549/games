// A UI-only view of the exact combat roster. No game ticks or writes.
import {drawMarchMember} from './scene.js?v=preview-c25';
export function paintRosterMarch(canvas, party, selectedSlot, t, reduced) {
  if (!canvas?.isConnected) return;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
  if (!w||!h) return;
  if (canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const c=canvas.getContext('2d');if(!c)return;
  c.setTransform(dpr,0,0,dpr,0,0);
  const horizon=c.createLinearGradient(0,0,0,h);
  horizon.addColorStop(0,'#1a1738');horizon.addColorStop(.55,'#3b2b56');horizon.addColorStop(1,'#17182f');
  c.fillStyle=horizon;c.fillRect(0,0,w,h);
  const motion=reduced?0:t;
  for(let i=0;i<22;i++){const x=(i*79.43+motion*3)%w,y=10+(i*31)%53;c.fillStyle=i%4?'#f6d5bc47':'#ffe3b498';c.fillRect(x,y,i%5?1:2,1);}
  for(let ridge=0;ridge<2;ridge++){
    c.fillStyle=ridge?'#2c274a':'#433252';
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w+12;x+=12) {
      const q=(x-motion*(ridge?12:6));
      c.lineTo(x,h*(.58+ridge*.12)-Math.pow(Math.abs(Math.sin(q*.021+ridge)),3)*h*.21);
    }
    c.lineTo(w,h);c.fill();
  }
  c.beginPath();c.moveTo(w*.46,h*.39);c.bezierCurveTo(w*.62,h*.49,w*.33,h*.78,w*.06,h);c.lineTo(w*.92,h);c.bezierCurveTo(w*.68,h*.84,w*.60,h*.59,w*.49,h*.39);
  c.fillStyle='#6e536468';c.fill();
  for(let i=0;i<6;i++) {
    const p=((i/6+motion*.35)%1)**1.5;
    c.fillStyle='#e9b38b4f';c.fillRect(w*(.48-p*.09),h*(.43+p*.54),2+p*12,1+p);
  }
  for (const i of [0,1,2,3]) {
    const member=party[i];if(!member)continue;
    const front=i<2,x=w*(front?(i%2?.64:.36):(i%2?.72:.28)),y=h*(front?.66:.91),s=Math.min(h*.020,w*.009);
    c.beginPath();c.ellipse(x,y,s*10,s*2.6,0,0,Math.PI*2);c.fillStyle='#10091a91';c.fill();
    if(i===selectedSlot){c.beginPath();c.ellipse(x,y,s*11,s*3.25,0,0,Math.PI*2);c.strokeStyle='#ffd99a';c.lineWidth=1.3;c.stroke();}
    c.save();c.translate(x,y);c.scale(s*(front?.84:1),s*(front?.84:1));
    drawMarchMember(c,member,i,motion+i*.64,!reduced);c.restore();
  }
}
