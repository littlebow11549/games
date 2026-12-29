// Run in the game iframe's inspector on a dev build. Does not change the game loop.
// await sampleBattle({label:'cold', seconds:30})
async function sampleBattle({label,seconds=30}) {
  const g = window.__game;
  if (!g?.stage || g.phase !== 'combat' || g.paused || !label ||
      !Number.isFinite(seconds) || seconds < 1 || seconds > 120)
    throw Error('Use dev=all during active combat with a label and 1–120 seconds');
  const stage = g.stage, rows = [], startFrames = g.stats.frames;
  const info = g.renderer.info, canvas = g.renderer.domElement;
  const size = [canvas.width,canvas.height];
  const flags = new Set();
  const timing = () => ({hitstop:g.pres.hitstop>0, slow:g.slow.t>0, cut:!!g.pres.cutActive});
  let first, last, sim, frames, previous;
  const hidden = () => flags.add('visibility changed');
  document.addEventListener('visibilitychange',hidden);
  try {
    await new Promise((resolve,reject) => {
      function sample(now) {
        try {
          if (document.hidden || g.stage !== stage || g.phase !== 'combat')
            throw Error('Lost focus or left stage');
          if (g.paused || g.kaijuOn || g.orientationBlocked) flags.add('interrupted');
          if (canvas.width !== size[0] || canvas.height !== size[1]) flags.add('resized');
          const state = timing();
          first ??= now;
          if (last !== undefined) {
            const hero = g.party.active, r = info.render;
            rows.push({
              t:now-first, gap:now-last, gameMs:(g.time-sim)*1000,
              renders:g.stats.frames-frames, room:stage.activeRoom?.id, hero:hero.id,
              action:hero.mesh?.userData.artHero?.current?.getClip()?.name,
              previous, state, dodge:!!g.party.dodge, chainMs:Math.max(0,g.party.dodgeWin)*1000,
              wave:g.stage.rooms[g.stage.activeRoom?.id]?.wave,
              x:hero.x,z:hero.z,
              enemies:g.foes.filter(f=>!f.dead).length, boss:stage.boss?.def.id,
              calls:frames===g.stats.frames?null:r.calls, triangles:frames===g.stats.frames?null:r.triangles, textures:info.memory.textures
            });
          }
          last=now; previous=state; sim=g.time; frames=g.stats.frames;
          if (now-first >= seconds*1000) resolve();
          else requestAnimationFrame(sample);
        } catch(e) { reject(e); }
      }
      requestAnimationFrame(sample);
    });
  } finally { document.removeEventListener('visibilitychange',hidden); }
  if (frames <= startFrames || !rows.some(r=>r.renders>0 && r.gameMs>0))
    throw Error('No moving combat frames');
  const gaps = rows.map(r=>r.gap).sort((a,b)=>a-b);
  const q = p => +gaps[Math.ceil(gaps.length*p)-1].toFixed(2);
  const slow = rows.filter(r=>r.gap>33.3);
  let run=0, longest=0;
  for (const r of rows) {
    run = r.gap>33.3 ? run+r.gap : 0;
    longest=Math.max(longest,run);
  }
  return {label,version:window.EW.VERSION,stage:stage.id,look:new URLSearchParams(location.search).get('look')||'default',
    difficulty:g.diff.id,cityReview:g.cityReview,team:g.party.heroes.map(h=>h.id),
    size,dpr:devicePixelRatio,flags:[...flags],intervals:gaps.length,elapsedMs:last-first,
    rafGapMs:{p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),over33_3:slow.length,longestRunMs:+longest.toFixed(2)},
    rows};
}
