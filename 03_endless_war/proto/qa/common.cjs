// QA 共用：--view 寬x高（預設 390x844 直式）、--out 資料夾；用手機模擬開頁（直式閘門才會作用），
// 開場說明一律先在直式關掉（選單類畫面只用直式），需要橫式時再轉成橫式進戰鬥。
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const serve = require('./serve.cjs');

const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function arg(name, def) { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; }
function parseView(v) {
  const m = /^(\d+)x(\d+)$/.exec(v || '');
  if (!m) throw new Error(`--view 格式要是 寬x高，收到 ${v}`);
  return { width: +m[1], height: +m[2] };
}

const VIEW = parseView(arg('--view', '390x844'));
const LAND = VIEW.width > VIEW.height;
const TAG = `${LAND ? 'land' : 'port'}_${VIEW.width}x${VIEW.height}_`;
const OUT = arg('--out', path.join(os.tmpdir(), 'endless-proto-qa'));
fs.mkdirSync(OUT, { recursive: true });

async function open({ dpr = 1, query = '' } = {}) {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: PORTRAIT, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, userAgent: UA });
  const page = await ctx.newPage();
  const errors = [], warnings = [];
  page.on('console', (m) => {
    const t = m.type(), x = m.text();
    if (t === 'error') errors.push(x); else if (t === 'warning' && !/GL Driver Message/.test(x)) warnings.push(x);
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(url + query, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__proto && window.__proto.state().frames > 5);
  // 重載偵測：頁面重新載入會清掉這個標記
  await page.evaluate(() => { window.__qaBoot = 'boot-' + Date.now(); });
  const S = () => page.evaluate(() => window.__proto.state());
  const close = async () => { await browser.close(); srv.close(); };
  return { srv, browser, ctx, page, errors, warnings, S, close, url };
}

/** 切換視窗方向並等鏡頭與 HUD 重排 */
async function setView(page, view, ms = 350) {
  await page.setViewportSize(view);
  await page.waitForTimeout(ms);
}

async function gateOn(page) {
  return page.evaluate(() => {
    const el = document.getElementById('rotate');
    return getComputedStyle(el).display !== 'none' && window.__proto.state().gate === true;
  });
}

/** 直式按 Enter 關掉開場說明；--view 是橫式時再轉成橫式 */
async function beginRun(page) {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__proto.state().phase === 'start', null, { timeout: 5000 });
  if (LAND) await setView(page, LANDSCAPE);
}

/** 全滅或結算畫面：橫式時要先轉回直式才看得到並操作，按 R 後再轉回原方向。回傳閘門檢查結果。 */
async function restartViaPortrait(page) {
  const res = { blockedInLandscape: null, clearInPortrait: null };
  if (LAND) {
    res.blockedInLandscape = await gateOn(page);
    await setView(page, PORTRAIT, 250);
    res.clearInPortrait = !(await gateOn(page));
  }
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(300);
  if (LAND) await setView(page, LANDSCAPE, 250);
  return res;
}

module.exports = { PORTRAIT, LANDSCAPE, VIEW, LAND, TAG, OUT, arg, open, setView, gateOn, beginRun, restartViaPortrait };
