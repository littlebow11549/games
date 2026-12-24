// Chapter 2. Coordinates use the dungeon's X / south-positive Z plane.
import { t } from '../core/i18n.js';
import { installTideArt } from './tide-art.js';

const inside = (h,[x,z,u,v]) => h.x>=x && h.x<=u && h.z>=z && h.z<=v;
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const arrows = ['→','↘','↓','↙','←','↖','↑','↗'];
function bearing(h,p) {
  return arrows[(8+Math.round(Math.atan2(p.z-h.z,p.x-h.x)*4/Math.PI))%8]+' '+Math.ceil(distance(h,p))+' m';
}

export class Tides {
  constructor(stage, data) {
    this.s=stage;
    this.data=data;
    this.steps={};
    this.wells=[];
    if (data.wells) {
      const r=stage.map.byId.boss;
      for (let i=0;i<9;i++) {
        const a=i*Math.PI*2/9;
        this.wells.push({x:r.cx+Math.sin(a)*data.wells.radius,z:r.cz-Math.cos(a)*data.wells.radius});
      }
    }
    this.retry();
    if (typeof document!=='undefined') this.art=installTideArt(this);
  }

  hide() {
    if (this.prompt) this.s.g.hud.holdPrompt(false,0);
    this.prompt=false; this.hold=0;
  }
  stopHazards() {
    this.warning?.remove();
    this.warning=null; this.hazard=null;
  }
  retry() {
    this.hide(); this.stopHazards();
    this.s.g.party.barrier=this.s.g.party.dome=null;
    this.bank=null;
    this.escortFailed=false;
    this.escortHp=this.data.escort?.hp;
    this.next=2; this.purified=0; this.index=0;
    this.drainLeft=0;
    for (const id of Object.keys(this.steps)) if (!this.s.rooms[id].cleared) delete this.steps[id];
  }
  enter(r) {
    this.hide(); this.bank=null; this.stopHazards(); this.next=2;
    if (r.id==='lighthouse' || r.id==='canal' || r.id==='village') this.s.g.hud.toast(t('sea.'+r.id));
  }
  wet(i) {
    const k=this.s.keys;
    if (this.data.escort) return !this.steps.sluice;
    return i<2 ? !k.has('tide1') : !k.has('tide2');
  }
  waterSpan(i) {
    const [,z,,v] = this.data.water[i];
    const drained = !this.data.escort && i===1 ? (this.steps.tidehall ?? 0) / 3 : 0;
    return (v-z) * Math.max(0,1-drained);
  }
  inWater(h) {
    return this.data.water.some((r,i)=>this.wet(i) && inside(h,r) && Math.abs(2*h.z-r[1]-r[3]) < this.waterSpan(i));
  }
  // 大水：在水中加速，不再吃水域減速。
  speed(h) { return this.inWater(h) && !this.s.g.bless?.has('bless02_c') ? this.data.slow : 1; }
  waveReady(r,st) {
    if (r.id==='tidehall') return (this.steps.tidehall??0) > st.wave+1;
    if (r.id==='drain') return !!this.steps.drain && this.drainLeft<=this.data.defense.sec/2;
  }
  blocked(r) {
    const c=this.data.controls[r.id];
    return !!c && ((this.steps[r.id]??0)<c.steps || (r.id==='drain' && this.drainLeft>0));
  }
  objective() {
    const s=this.s, id=s.activeRoom?.id, h=s.g.party.active, c=this.data.controls[id];
    if (c && this.blocked(s.activeRoom)) {
      if (this.drainLeft>0) return t('sea.guard',{n:Math.ceil(this.drainLeft)});
      const text=this.prompt ? t('sea.hold') : bearing(h,c);
      // All five exits are sealed while the hall is active. Remind the player
      // to return to the central bell only until its three charges are complete.
      const atExit=id==='tidehall' && s.sealed===id && distance(h,c)>=9;
      return t(atExit?'sea.bell.back':'sea.'+c.action+'.obj',{n:this.steps[id]??0,text});
    }
    if (id==='lighthouse') return t('sea.protect',{n:this.escortHp});
    if (id==='boss') return t(s.awakenFoe ? 'sea.awaken' : this.purified>=3 ? 'sea.finish':this.purifyHint(),{n:this.purified});
    if (s.sealed) return t('sea.fight');
    if (this.data.escort) return t(s.keys.has('bridge')?'sea.tower':'sea.route');
    return t(!s.keys.has('tide1')?'sea.first':!s.keys.has('tide2')?'sea.second':'sea.last');
  }
  /** 隊伍裡沒有能淨化的人時，只顯示擊敗首領。 */
  purifyHint() {
    const ids=this.s.g.party.heroes.map(h=>h.id), moon=ids.includes('yueli'), fox=ids.includes('baizhi');
    return moon&&fox ? 'sea.purify.both' : moon ? 'sea.purify' : fox ? 'sea.purify.baizhi' : 'sea.finish';
  }
  operate(dt,r,c) {
    const {g}=this.s, h=g.party.active;
    if (distance(c,h)>2.45 || !h.alive || g.party.dodge || g.party.dash) return this.hide();
    this.prompt=true;
    this.hold=g.input.held('interact') ? this.hold+dt : 0;
    if (this.hold+1e-6>=c.sec) {
      this.hold=0;
      const n=this.steps[r.id]=(this.steps[r.id]??0)+1;
      g.fx.ring(c.x,c.z,3.2,0x78fff3,.55);
      g.audio?.play('sfx_ui_confirm',{pitch:n*2});
      if (n>=c.steps) {
        if (r.id==='drain') { this.drainLeft=this.data.defense.sec; this.next=2; }
        if (r.id==='sluice') g.hud.toast(t('sea.dry'));
        return this.hide();
      }
    }
    g.hud.holdPrompt(true,this.hold/c.sec,'sea.'+c.action);
  }
  spawn(room,id) {
    if (id!=='enemy03' || !['canal','village'].includes(room.id)) return;
    const h=this.s.g.party.active;
    for (let n=0;n<8;n++) {
      const p={x:room.cx+(Math.random()-.5)*7,z:room.cz+(Math.random()-.5)*8};
      if (distance(h,p)>3) return p;
    }
  }
  water(h) {
    const {g}=this.s;
    if (!this.wet(0) || !this.data.deep.length) return;
    const pool=this.data.deep.find(a=>inside(h,a));
    if (!pool) {
      if (!this.data.deep.some(([x,z,u,v])=>inside(h,[x-.75,z-.75,u+.75,v+.75]))) this.bank={x:h.x,z:h.z};
      return;
    }
    const p=this.bank ?? {x:pool[0]-1,z:h.z};
    g.party.dash=g.party.dodge=null;
    g.party.place(p.x,p.z); g.fx.ring(p.x,p.z,1.6,0x79e7ff);
    g.hud.toast(t('sea.bank'));
  }
  purify(h,radius) {
    const b=this.s.boss;
    if (!b || b.down || this.purified>=3 || distance(h,b)>radius+b.radius) return;
    const reward=b.def.awaken.humanity.reward;
    this.s.g.fx.ring(b.x,b.z,4,0xffe6a0,.6);
    if (++this.purified===3) {
      b.vuln={t:reward.flashSec,mul:reward.dmgTakenMul};
      this.s.g.hud.banner(t('awaken.humanity'),reward.lineZh);
    }
  }
  // Warnings and hits share the same origin. Killing the marked hunter cancels his shot.
  pulse(dt,id,h) {
    const s=this.s, {g}=s, cfg=this.data;
    const spec=({lighthouse:cfg.escort,drain:cfg.defense,boss:cfg.wells})[id];
    if (!spec || (id==='drain' && !this.drainLeft) || s.awakenFoe || s.bossDead) {
      if (this.hazard) this.stopHazards();
      return;
    }
    if (this.hazard?.source?.dead) { this.stopHazards(); this.next=spec.interval; }
    this.next-=dt;
    if (this.next>0) return;
    if (!this.hazard) {
      let p, radius, source, well;
      if (id==='lighthouse') {
        source=g.foes.find(f=>f.room===id && !f.dead && f.id==='enemy08') ?? g.foes.find(f=>f.room===id && !f.dead);
        if (!source) return;
        p=cfg.escort; radius=2.6;
      } else if (id==='drain') {
        p={x:s.activeRoom.cx,z:s.activeRoom.cz}; radius=spec.radius;
      } else {
        if (!s.boss || s.boss.down) return;
        well=this.wells[this.index++ % 9];
        p={x:h.x,z:h.z}; radius=spec.pool;
        g.fx.ring(well.x,well.z,1.8,0xafec60,spec.warning);
        g.fx.bolt(well,p,0xbeff68,.45);
      }
      this.hazard={p,radius,source,well};
      this.warning=g.fx.telegraph({shape:'circle',r:radius},()=>p,()=>({x:0,z:1}),spec.warning,0xff7544);
      this.next=spec.warning;
      return;
    }
    const {p,radius,source,well}=this.hazard;
    this.stopHazards(); this.next=spec.interval-spec.warning;
    const hit=distance(h,p)<=radius;
    if (id==='lighthouse') {
      g.fx.bolt(source,p,0xffab53);
      if (hit) { g.fx.ring(p.x,p.z,radius,0x78ffdf); g.hud.toast(t('sea.block')); }
      else {
        this.escortHp=Math.max(0,this.escortHp-spec.damage);
        if (!this.escortHp) {
          this.escortFailed=true; g.lastHit=t('sea.lost'); s.onWipe();
        }
      }
    } else if (id==='drain') {
      if (hit) {
        const d=Math.max(.01,distance(h,p)), len=Math.min(d,spec.pull);
        g.party.move(h,(p.x-h.x)*len/d,(p.z-h.z)*len/d);
      }
      g.fx.ring(p.x,p.z,radius,0x61bfff);
    } else {
      g.fx.bolt(well,p,0xa2ff65); g.fx.disc(p.x,p.z,radius,0x87cf2d,.6);
      if (hit) g.party.hurt(spec.damage,{from:s.boss,name:t('sea.poison'),dot:{dps:2,sec:2}});
    }
  }
  update(dt) {
    const s=this.s,h=s.g.party.active,r=s.activeRoom,id=r?.id;
    const c=this.data.controls[id];
    if (c && s.sealed && this.blocked(r) && !this.drainLeft) this.operate(dt,r,c);
    else this.hide();
    if (this.drainLeft>0) this.drainLeft=Math.max(0,this.drainLeft-dt);
    if (r) this.water(h);
    this.pulse(dt,s.sealed,h);
    this.art?.update(dt);
  }
  dispose() { this.stopHazards(); this.hide(); this.art?.dispose(); }
}
