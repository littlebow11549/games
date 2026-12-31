// This synchronous head script removes an entry fragment before any game module runs.
(() => {
  const here = new URL(document.currentScript.src);
  const ready = () => document.readyState === 'loading'
    ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}))
    : Promise.resolve();
  function takeCode() {
    const code = new URLSearchParams(location.hash.slice(1)).get('gm') || '';
    history.replaceState(null, '', location.pathname + location.search);
    return code;
  }
  if (!location.hash.startsWith('#gm=')) {
    const preview = new URLSearchParams(location.search).get('preview') === '1';
    let artwork = 'atlas/kuroha-key.webp';
    if (preview) {
      const key = 'idle_party.review-hero.v1';
      let character = 'creator';
      try {
        character = sessionStorage.getItem(key) === 'creator' ? 'saleke' : 'creator';
        sessionStorage.setItem(key,character);
      } catch {}
      document.documentElement.dataset.reviewHero = character;
      artwork = 'gate-codex/review-'+character+'-v1.webp';
    }
    const preload = document.createElement('link');
    preload.rel='preload';
    preload.as='image';
    preload.fetchPriority='high';
    preload.href=new URL('../assets/runtime/pic/'+artwork,here).href;
    document.head.append(preload);
    window.addEventListener('hashchange', async () => {
      if (!location.hash.startsWith('#gm=')) return;
      let code = takeCode();
      document.documentElement.style.visibility = 'hidden';
      const destination = new URL('../admin/',here);
      try {
        const auth = await import(new URL('../admin/gm-gate.js?v=20261215-device-registry1',here));
        await auth.handoffFromGame(code,destination);
      } finally {
        code='';
        location.replace(destination);
      }
    });
    ready().then(async () => {
      await import(new URL('app.js?v=20261231-R6.8-monsters1', here));
      await import(new URL('mobile-shell.js?v=20261226-R6.6.2-gui7', here));
      await import(new URL('review-entry.js?v=20261215-review19e', here));
    });
    return;
  }
  let code = takeCode();
  document.documentElement.style.visibility = 'hidden';
  let exited = false;
  window.addEventListener('pagehide', () => {exited=true; code='';}, {once:true});
  ready().then(async () => {
    if (exited) return;
    document.body.replaceChildren();
    document.body.className = 'sj-treasury sj-gate';
    document.documentElement.className = 'sj-treasury';
    document.title = '營運入口 · 星之旅途';
    for (const file of ['css/ui-guide-tokens.css','css/ui-guide-commerce.css','admin/design-system.css']) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL('../'+file+(file==='admin/design-system.css'?'?v=20261215-ds031':'?v=20261215-GM36'),here);
      document.head.append(link);
    }
    const gate = document.createElement('main');
    gate.id = 'gm-gate';
    gate.className = 'gm-gate-card';
    gate.textContent = '正在驗證管理入口…';
    document.body.append(gate);
    document.documentElement.style.visibility = '';
    try {
      const auth = await import(new URL('../admin/gm-gate.js?v=20261215-device-registry1',here));
      if (exited) return;
      const task = auth.startEntry(gate,code,new URL('../admin/',here));
      code = '';
      await task;
    } catch {
      code='';
      gate.textContent = '管理入口暫時無法載入，請重新開啟完整管理網址。';
    }
  });
})();
