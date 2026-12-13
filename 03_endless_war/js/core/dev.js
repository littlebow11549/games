// ?dev=all 評測模式。介面依 data/combat/progression.json 的 devAll；使用獨立存檔、不寫紀錄。
export function installDev(g) {
  const api = {
    stages: () => g.stageIds.slice(),
    start: (id = '1-1') => { if (g.levels[id]) g.startStage(id, { briefing: false });
      else if (g.evaluating && ['2-1','2-2'].includes(id)) void g.enterStage(id);
      else if (g.stageIds.includes(id)) void g.review?.run(id);
      return api.state(); },
    gotoStage: (id) => api.start(id),
    jumpToBoss: () => { g.stage?.jumpToBoss(); return api.state(); },
    gotoBoss: () => api.jumpToBoss(),
    goto: (room) => g.stage?.teleport(room),
    fill: () => { g.meter = 100; for (const h of g.party.heroes) { h.alive = true; h.hp = h.maxHp; } return api.state(); },
    fillMeter: () => { g.meter = 100; return g.meter; },
    god: (on = true) => { g.dev.god = on; return on; },
    killBoss: () => { g.stage?.boss?.hurt(1e9); return api.state(); },
    awaken: () => { g.stage?.awakenFoe && g.stage.awaken(); return api.state(); },
    difficulty: (id) => { g.save.data.settings.difficulty = id; return g.diff.id; },
    blessing: (id) => { const b = g.bless.byId.get(id); if (b) { const r = g.bless.rollRarity(b); g.applyBlessing(g.bless.makeCard(b, r)); } return g.bless.ids; },
    /** 關掉正在播的劇情卡（等同按「跳過」）；沒有劇情卡回傳 false。 */
    skipStory: () => { const b = document.querySelector('#story .st-skip'); b?.click(); return !!b; },
    /** 目前劇情卡的 CG 用途 ID 與進度（沒有則 null）。 */
    storyState: () => { const el = document.querySelector('#story'); return el ? { cg: el.querySelector('.st-img').src.match(/(?:cg|chapters)\/(cg\d+)\.webp/)?.[1] ?? null, prog: el.querySelector('.st-prog').textContent, paused: g.paused } : null; },
    skipDialog: () => { api.skipStory(); g.pres.skipCutIn(); g.hud.el.overlay.hidden = true; g.paused = false; g.briefing?.(false); return true; },
    kaiju: async (n = 1, opts) => { const { startKaiju } = await import('../kaiju/index.js'); const b = await startKaiju(g, n, opts); return b.snapshot(); },
    kaijuState: async () => (await import('../kaiju/index.js')).currentKaiju()?.snapshot() ?? null,
    story: (id = '1-1') => { import('../ui/story.js').then((m) => m.playStory(document.body, m.STORY_FLOW[id], { reduce: g.reduceMotion, save: g.save })); return true; },
    chapterStory: async (id) => {
      const { playStory, STORY_CHAPTER_REVIEW } = await import('../ui/story.js');
      if (!Object.hasOwn(STORY_CHAPTER_REVIEW, id) || g.storyOn || g.phase !== 'menu') return false;
      const was = g.paused; g.storyOn = true; g.paused = true; g.input.reset();
      try { return await playStory(g.root, STORY_CHAPTER_REVIEW[id], { reduce: g.reduceMotion, save: g.save }); }
      finally { g.paused = was; g.storyOn = false; g.input.reset(); g.last = 0; }
    },
    state: () => ({
      phase: g.phase, stage: g.stage?.id ?? null, room: g.stage?.current?.id ?? null, sealed: g.stage?.sealed ?? null, keys: [...(g.stage?.keys ?? [])],
      enemies: g.foes.filter((f) => !f.dead).length, boss: g.stage?.boss ? { id: g.stage.boss.id, hp: Math.round(g.stage.boss.hp), dead: g.stage.boss.dead } : null,
      core: g.stage?.core ? { hp: Math.round(g.stage.core.hp), dead: g.stage.core.dead } : null, fighting: !!g.stage?.sealed, time: +g.time.toFixed(2),
      meter: Math.round(g.meter), hero: g.party ? { id: g.party.active.id, hp: Math.round(g.party.active.hp), x: +g.party.active.x.toFixed(1), z: +g.party.active.z.toFixed(1) } : null,
      done: !!g.stage?.done, difficulty: g.diff.id, bless: g.bless.ids, overdrive: { ...g.overdrive.v, berserk: !!g.overdrive.berserk }, summon: { unlocked: g.summons.unlocked, cd: +g.summons.cd.toFixed(1), active: !!g.summons.run }, awaken: !!g.stage?.awakenFoe, audio: g.audio ? { ...g.audio.stats, muted: g.audio.muted, unlocked: g.audio.unlocked, music: g.audio.wantMusic, playing: g.audio.curMusic?.id ?? null, sfxLog: g.audio.sfxLog ?? [] } : null, paused: g.paused, blessings: g.stage?.blessings ?? [], shards: g.stage?.shards ?? [], pres: g.pres.stats, version: globalThis.EW?.VERSION,
    }),
  };
  globalThis.__dev = api;
  return api;
}
