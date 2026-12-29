// Serve 03_endless_war locally, then run:
// node tools/tests/audit-hero-browser.cjs http://127.0.0.1:8079 [output-directory]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    // Keep the real import map, assets and replay planner. Avoid a second renderer.
    await page.route('**/review/ew-audit/studio.js*', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
    await page.goto(process.argv[2] + '/review/ew-audit/');
    const results = await page.evaluate(async () => {
      const THREE = await import('three'), { createStage } = await import('./fx/stage.js');
      const rows = (await (await fetch('./fx/catalog.json')).json()).filter(r => r.type === 'ult');
      const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      const width = 400, height = 250;
      gl.setSize(width, height);
      const results = {};
      for (const row of rows) {
        const { id } = row;
        const frames = id.includes('hailan') ? [.12, .28, .49, .76] : [.15, .45];
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = frames.length * height;
        const c = canvas.getContext('2d', { willReadFrequently: true });
        for (const mode of [0, 3]) {
          const stage = await createStage({ ...row, auditReview: mode });
          let age = 0;
          for (const [j, t] of frames.entries()) {
            stage.frame(t - age, gl);
            age = t;
            c.drawImage(gl.domElement, mode ? width : 0, j * height);
          }
          stage.close();
        }
        const left = c.getImageData(0, 0, width, canvas.height).data;
        const right = c.getImageData(width, 0, width, canvas.height).data;
        let changed = 0;
        for (let i = 0; i < left.length; i += 4) {
          const delta = j => Math.abs(left[i + j] - right[i + j]);
          if (delta(0) + delta(1) + delta(2) > 20) changed++;
        }
        results[id] = { changed, png: changed && canvas.toDataURL('image/png').split(',')[1] };
      }
      gl.dispose();
      return results;
    });
    assert.deepEqual(errors, []);
    const revisions = new Set(['weiyan_ult', 'bond_weiyan_shenting', 'baizhi_ult', 'bond_shenting_baizhi',
      'hailan_ult', 'bond_hailan_shipo']);
    const out = process.argv[3];
    if (out) fs.mkdirSync(out, { recursive: true });
    for (const [id, { changed, png }] of Object.entries(results)) {
      console.log(id, changed);
      if (revisions.delete(id)) {
        assert.ok(changed > 200, id);
        if (out) fs.writeFileSync(path.join(out, id + '.png'), Buffer.from(png, 'base64'));
      } else assert.equal(changed, 0, id);
    }
    assert.equal(revisions.size, 0);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
