// Run against a local game server, e.g. node tools/qa/ultimate-edges.cjs http://localhost:3000/
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check() {
  const url = new URL(process.argv[2]);
  url.searchParams.set('handheld', '1');
  url.searchParams.set('dev', 'all');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--disk-cache-size=2048'] });
  try {
    const page = await browser.newPage({ isMobile: true, hasTouch: true,
      viewport: { width: 393, height: 657 }, reducedMotion: 'no-preference' });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game && document.documentElement.dataset.ready);
    const ids = await page.evaluate(() => {
      const g = window.__game;
      g.frame = () => {}; // Step the cut-in queue manually instead of waiting on the game clock.
      return ['weiyan','shenting','baizhi','yueli','hailan','shipo','divine',
        ...g.data.resonance.bonds.list.map(b => b.id), 'summon_zhuyan'];
    });
    for (const [width, height] of [[393,657], [844,390], [768,1024]]) {
      await page.setViewportSize({width, height});
      for (const id of ids) {
        const result = await page.evaluate(async id => {
          const g = window.__game, pres = g.pres;
          const {playHighlight} = await import('./js/ui/presentation.js?v=' + EW.VERSION);
          pres.resetCutIns();
          if (id === 'summon_zhuyan') {
            await pres.prepareUltArt(id);
            pres.cutIn({heroId:'summon', artKey:id, name:'朱厭撼地', sec:1.5});
          } else await playHighlight(g, id, () => true, id.startsWith('bond_'));
          pres.update(.001);
          const root = document.querySelector('#cutin');
          const frame = root.querySelector('.ult-window');
          const motion = root.getAnimations({subtree:true});
          for (const a of motion) a.pause();
          let gap = 0;
          for (let ms = 0; ms <= 420; ms += 5) {
            for (const a of motion) a.currentTime = ms;
            const box = frame.getBoundingClientRect();
            gap = Math.max(gap, box.left, innerWidth - box.right);
          }
          return {gap, active:root.classList.contains('on') && !!root.dataset.ult,
            faded:getComputedStyle(frame).maskImage !== 'none',
            titleBottom:root.querySelector('.ult-mark').getBoundingClientRect().bottom};
        }, id);
        const context = width + 'x' + height + ' ' + id + ' ' + JSON.stringify(result);
        assert.ok(result.active && !result.faded && result.gap < .1 && result.titleBottom <= height, context);
      }
      console.log(width, height, ids.length, 'edge checks passed');
    }
  } finally { await browser.close(); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
