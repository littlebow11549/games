"""Test the three Summit Limit titles, rail, favorites and launch into CMS.
Local QA uses ports 3216 (center) and 3215 (cms_system). For production:
python3 tools/qa/summit-limit.py https://littlebow11549.github.io/games/ /tmp/summit-site
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse,parse_qs
import sys,shutil
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3216/'
live='github.io' in base
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/summit-hub')
out.mkdir(parents=True,exist_ok=True)
target='https://mootech-asia.github.io/cms_system/event/20261230_summit_limit/'
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
 for w,h in [(390,844),(1440,900),(360,640),(820,1180)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<800,has_touch=w<800,locale='zh-TW')
  if not live:
   ctx.route('https://mootech-asia.github.io/cms_system/**',lambda r:r.fulfill(response=r.fetch(url=r.request.url.replace('https://mootech-asia.github.io/cms_system/','http://127.0.0.1:3215/'))))
  page=ctx.new_page()
  ctx.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(24000)
  page.goto(base+'?game=summit-limit&lang=zh-Hant',wait_until='domcontentloaded')
  page.wait_for_selector('#hero-play')
  page.locator('#slides').wait_for()
  for lang,suf,title in [('zh-Hant','zh','巔峰極限'),('en','en','Summit Limit'),('ja','ja','限界登頂')]:
   page.select_option('#language',lang)
   page.evaluate('window.scrollTo(0,0)')
   page.wait_for_function("()=>document.querySelector('#world .on .art-bg')?.complete")
   page.evaluate("Promise.all([...document.querySelectorAll('#world .on img,#hero-logo,[data-art=summit-limit] img,[data-game-id=summit-limit] img')].map(i=>{i.loading='eager';return i.decode()}))")
   assert page.locator('#hero-logo').get_attribute('alt')==title
   assert page.locator('#hero-logo').get_attribute('src').endswith('logo_'+suf+'.webp')
   area=page.locator('#hero-play')
   assert area.evaluate('(el)=>{const b=el.getBoundingClientRect();return b.left>=0 && b.right<=innerWidth && b.top>0 && b.bottom<=innerHeight}')
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   url=area.get_attribute('href')
   assert url.startswith(target) and parse_qs(urlparse(url).query)['lang']==[suf]
   assert page.locator('[data-game-id=summit-limit] a').get_attribute('href')==url
   assert parse_qs(urlparse(url).query)['hub_lang']==[lang]
   page.screenshot(path=out/f'{suf}{w}.png')
   if lang=='zh-Hant':
    page.locator('[data-game-id=summit-limit]').screenshot(path=out/f'card{w}.png')
    page.locator('[data-favorite-id=summit-limit]').click()
    page.locator('[data-filter=favorites]').click()
    assert page.locator('.game-card').count()==1
    page.locator('[data-filter=all]').click()
    page.evaluate('window.scrollTo(0,0)')
   if w==390 or (w==1440 and suf=='zh'):
    with page.expect_popup() as other:
     area.click()
    game=other.value
    game.wait_for_selector('#brand img')
    assert game.title()==title,(game.title(),title)
    assert game.locator('#btnShare').count()==0
    game.wait_for_selector('#stage.equipped')
    game.locator('#action').click()
    game.wait_for_selector('.current .ice:enabled')
    game.locator('#secondary').click()
    game.locator('.current .ice:enabled').first.click()
    game.locator('#action.collect').wait_for()
    game.locator('#action').click()
    game.wait_for_selector('dialog[open] .big')
    assert game.locator('dialog[open] .big').inner_text().strip()=='120'
    game.close()
   print(suf,w,title,'PASS',flush=True)
  page.locator('#rail button').nth(1).click()
  assert page.locator('#hero-logo').get_attribute('data-game')=='skybound-riders'
  page.locator('#rail button').nth(2).click()
  assert page.locator('#hero-logo').get_attribute('data-game')=='shark-rush'
  page.locator('#rail button').first.click()
  assert page.locator('#hero-logo').get_attribute('data-game')=='summit-limit'
  ctx.close()
 browser.close()
print('Hub errors',errors)
assert not errors
