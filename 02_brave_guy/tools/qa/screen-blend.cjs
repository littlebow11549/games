// Run against a served 02_brave_guy directory. Read actual WebGL pixels: the
// bundled Three.js sprite shader does not premultiply its own output.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(url) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage();
    // An empty same-origin document allows native module loading without starting a game.
    const base = new URL(url.endsWith('/') ? url : url + '/');
    const blank = new URL('qa-screen.html', base).href;
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(blank);
    const checks = await page.evaluate(async () => {
      const T = await import('./vendor/three/three.module.min.js');
      const { screenSpriteMaterial } = await import('./js/energy-art.js');
      const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
      renderer.setSize(32, 32);
      const scene = new T.Scene();
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, .01, 10);
      camera.position.z = 3;
      const material = screenSpriteMaterial({ color: 0xe68d53 });
      scene.add(new T.Sprite(material));
      const gl = renderer.getContext(), pixel = new Uint8Array(4), results = [];
      for (const background of [0x26344b, 0xe9d7ad]) {
        renderer.setClearColor(background);
        const backdrop = [background >> 16, background >> 8 & 255, background & 255];
        for (const alpha of [0, .16, .57, 1]) {
          material.opacity = alpha;
          renderer.render(scene, camera);
          gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          const expected = [230, 141, 83].map((source, i) =>
            Math.round(backdrop[i] + (255 - backdrop[i]) * source / 255 * alpha));
          results.push({ background, alpha, expected, actual: Array.from(pixel.slice(0, 3)) });
        }
      }
      material.dispose();
      renderer.dispose();
      return results;
    });
    for (const check of checks) {
      assert(check.actual.every((value, i) => Math.abs(value - check.expected[i]) <= 2), JSON.stringify(check));
    }
    console.log('Passed all eight Screen blend samples on light and dark backgrounds.');
  } finally {
    await browser.close();
  }
}
verify(process.argv[2] || 'http://127.0.0.1:8765/').catch(error => { console.error(error); process.exitCode = 1; });
