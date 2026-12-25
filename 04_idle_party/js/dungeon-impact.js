// Visuals consume only confirmed HP changes, including multiple hits in one frame.
export function dungeonImpact() {
  let start, previous, lane=0;
  const hits=[];
  function update(state,now,lowMotion) {
    start??=now;
    if (previous?.seq!==state.seq || previous?.finishAt!==state.finishAt) {
      const hp=[...state.party.map(hero=>hero.hp),Math.max(0,state.enemy.hp)];
      if(previous && previous.seq<=state.seq) hp.forEach((value,slot)=>{
        const damage=previous.hp[slot]-value;
        if (damage>0) hits.push({slot,lane:slot===4?lane++%4:0,damage:Math.ceil(damage),time:now+(lowMotion?0:.16)});
      });
      previous={seq:state.seq,finishAt:state.finishAt,hp};
    }
    while(hits.length && now-hits[0].time>.65)hits.shift();
    const age=state.finishAt==null?0:now-state.finishAt;
    return {
      approach:lowMotion?0:Math.max(0,1-(now-start)/.42)**2,
      fall:state.won && age>0 ? lowMotion?0:Math.min(1,Math.max(0,(age-.22)/.44)) : 0,
      recoil(slot){
        if(lowMotion)return 0;
        const hit=hits.findLast(h=>h.slot===slot && h.time<=now);
        return hit?Math.sin(Math.min(1,(now-hit.time)/.24)*Math.PI):0;
      }
    };
  }
  function draw(c,pos,ep,w,h,now,lowMotion,glow=false) {
    c.save();
    c.textAlign='center'; c.lineJoin='round';
    for(const hit of hits){
      const t=(now-hit.time)/.65;
      if(t<0)continue;
      const enemy=hit.slot===4, p=enemy?ep:pos[hit.slot];
      const x=p[0]+(enemy?(hit.lane%2?1:-1)*w*.081:0);
      const y=p[1]-h*(enemy?.18:.14)-(hit.lane>=2?w*.07:0);
      c.globalAlpha=lowMotion?1:Math.min(1,(1-t)*4);
      if(!lowMotion && !glow && t<.38){
        c.save(); c.translate(x,y);
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);
          const r=(.15+t)*h*.27;
          c.fillStyle=i%2?'#fffbd7':enemy?'#ffd45a':'#ff8672';
          c.beginPath(); c.moveTo(r*.3,0); c.lineTo(r,1.8); c.lineTo(r+8,0); c.lineTo(r,-1.8); c.fill();
        }
        c.restore();
      }
      const label='−'+hit.damage.toLocaleString('zh-TW');
      const top=Math.max(24,y-h*(lowMotion?.10:.04+.19*(1-(1-t)**2)));
      c.font='900 '+Math.round(Math.min(22,w*.055))+'px system-ui';
      c.strokeStyle='#241529'; c.lineWidth=4;
      c.strokeText(label,x,top);
      c.fillStyle=enemy?'#ffe594':'#ffaba7'; c.fillText(label,x,top);
    }
    c.restore();
  }
  return {update,draw};
}
