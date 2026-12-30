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
mirror='https://littlebow11549.github.io/mootech/cms_system/'
target=mirror+'event/20261230_summit_limit/'
errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
 for w,h in [(390,844),(1440,900),(360,640),(820,1180)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<800,has_touch=w<800,locale='zh-TW')
  if not live:
   ctx.route(mirror+'**',lambda r:r.fulfill(response=r.fetch(url=r.request.url.replace(mirror,'http://127.0.0.1:3215/'))))
  ctx.on('request',lambda r:errors.append(('wrong host',r.url)) if urlparse(r.url).hostname=='mootech-asia.github.io' else None)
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
   assert url.split('?')[0]==target and parse_qs(urlparse(url).query)=={'from':['game-center'],'lang':[suf],'hub_lang':[lang]}
   assert page.locator('[data-game-id=summit-limit] a').get_attribute('href')==url
   page.screenshot(path=out/f'{suf}{w}.png')
   if lang=='zh-Hant':
    page.locator('[data-game-id=summit-limit]').screenshot(path=out/f'card{w}.png')
    page.locator('[data-favorite-id=summit-limit]').click()
    page.locator('[data-filter=favorites]').click()
    assert page.locator('.game-card').count()==1
    page.locator('[data-filter=all]').click()
    page.evaluate('window.scrollTo(0,0)')
   if w==390 or (w==1440 and suf=='zh'):
    # Cover both the featured play button and the collection link.
    if w==1440:area=page.locator('[data-game-id=summit-limit] a')
    with page.expect_popup() as other:
     area.click()
    game=other.value
    game.wait_for_selector('#brand img')
    assert game.url==url,game.url
    assert game.title()==title,(game.title(),title)
    assert game.locator('#btnShare').count()==0
    game.wait_for_selector('#stage.equipped')
    game.locator('#help').click()
    assert game.locator('.event-rule').count()==2
    game.locator('.forecast summary').click()
    assert game.locator('.forecast tbody tr').count()==7
    assert game.locator('.forecast tbody tr').last.locator('td').all_inner_texts()==['20%','12%','12%','56%']
    game.locator('#close').click()
    coins=lambda:int(game.locator('#coins').inner_text().replace(',',''))
    before=coins()
    game.locator('#action').click()
    game.wait_for_selector('.current .ice:enabled')
    assert coins()==before-100
    game.locator('#secondary').click()
    # On Easy the single trap is visible after scouting. Pick a distant edge
    # so both it and its inward neighbor are safe. A slide can still cancel
    # this attempt. Keep the real draw and check that it never charges twice.
    trap=game.locator('.current .trap:disabled').evaluate('el=>el.cellIndex')
    origin=0 if trap>1 else 4
    for _ in range(12):
        game.locator('.current .ice').nth(origin).click()
        game.locator('.current .ice:enabled').first.wait_for()
        if game.locator('#action.collect:enabled').count():
            break
        assert coins()==before-100
        assert game.locator('#gauge b').inner_text()=='0 / 7'
        assert game.locator('.current .trap:disabled').evaluate('el=>el.cellIndex')==trap
    assert game.locator('#gauge b').inner_text()=='1 / 7'
    assert abs(game.locator('.visited').evaluate('el=>el.cellIndex')-origin)<=1
    game.locator('#action.collect').wait_for()
    game.locator('#action').click()
    game.wait_for_selector('dialog[open] .big')
    assert game.locator('dialog[open] .big').inner_text().strip()=='120'
    assert coins()==before+20
    resources=game.evaluate("performance.getEntriesByType('resource').map(e=>e.name).filter(u=>u.startsWith('http'))")
    assert any(u.startswith(target+'assets/js/game.js') for u in resources),resources
    assert all(u.startswith(mirror+'event/') for u in resources),resources
    print('Launched',game.url,len(resources),'resources, collected 120',flush=True)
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
