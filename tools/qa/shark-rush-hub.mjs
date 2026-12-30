// Node 20+. Pass --browser to check the real Game Center and WebGL build with Playwright.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=path=>readFileSync(new URL('../../'+path,import.meta.url))
const record=JSON.parse(read('assets/records/game_center_record05_shark_rush.json').toString())
const assets=[...record.runtime,...record.originals]
assert.equal(record.runtime.length,6)
assert.equal(new Set(assets.map(x=>x.path)).size,assets.length)
for(const item of assets){
  const data=read(item.path)
  assert.equal(data.length,item.bytes,item.path)
  assert.equal(createHash('sha256').update(data).digest('hex'),item.sha256,item.path)
}
for(const [slot,w,h] of [['SH16-I',480,480],['SH16-D',1536,1024],['SH16-M',1024,1536]]){
  const image=record.runtime.find(x=>x.kind===slot)
  assert.ok(image&&image.width===w&&image.height===h)
}
console.log('Verified Shark Rush assets',assets.length)

if(process.argv.includes('--browser')){
  const {chromium}=await import('playwright')
  const browser=await chromium.launch()
  try{
    for(const [width,height,mobile,skin] of [[390,844,true,''],[1440,900,false,''],[390,844,true,'ar082']]){
      const context=await browser.newContext({
        viewport:{width,height},screen:{width,height},isMobile:mobile,hasTouch:mobile,
        ...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/128.0 Mobile Safari/537.36'}:{}),
        reducedMotion:'reduce'
      })
      const page=await context.newPage()
      const url=new URL(process.env.GAME_CENTER_URL||'https://littlebow11549.github.io/games/')
      url.searchParams.set('game','shark-rush')
      url.searchParams.set('lang','zh-Hant')
      if(skin)url.searchParams.set('gui',skin)
      const problems=[]
      const watch=p=>p.on('pageerror',e=>problems.push(e.message))
      watch(page)
      await page.goto(url.href,{waitUntil:'domcontentloaded'})
      const card=page.locator('[data-game-id="shark-rush"]')
      const selected=page.locator('#world [data-art="shark-rush"] .art-bg')
      await selected.evaluate(img=>img.decode())
      assert.ok((await selected.evaluate(img=>img.currentSrc)).endsWith(mobile?'mobile.jpg':'desktop.jpg'))
      for(const [lang,title] of Object.entries(record.title)){
        const code=lang==='zh-Hant'?'zh':lang
        await page.selectOption('#language',lang)
        assert.equal(new URL(page.url()).searchParams.get('lang'),lang)
        assert.equal(await page.locator('#hero-logo').getAttribute('alt'),title)
        const tile=card.locator('.tile')
        await tile.scrollIntoViewIfNeeded()
        const badge=card.locator('.tile-logo')
        await card.locator('.art-bg').evaluate(img=>img.decode())
        await badge.evaluate(img=>img.decode())
        assert.ok((await badge.getAttribute('src')).includes('shark-rush_logo_'+code+'.'))
        if(skin){
          const art=await badge.boundingBox(),caption=await card.locator('.tile-info').boundingBox()
          assert.ok(art.y+art.height<=caption.y+1,'badge must clear the caption')
        }
        const target=new URL(await tile.getAttribute('href'),page.url())
        assert.ok(target.pathname.endsWith(record.sourceEvent+'play.html'))
        assert.equal(target.searchParams.get('from'),'game-center')
        assert.equal(target.searchParams.get('lang'),code)
        assert.equal(target.searchParams.get('hub_lang'),lang)
        assert.equal(target.searchParams.get('standalone'),'1')
        assert.equal(await page.locator('#hero-play').evaluate(el=>el.href),target.href)
        if(!skin){
          const opened=context.waitForEvent('page')
          await tile.click()
          const game=await opened
          watch(game)
          game.setDefaultTimeout(60000)
          const crest=game.locator('#choices .brand')
          await crest.evaluate(img=>img.decode())
          assert.equal(await crest.getAttribute('alt'),title)
          assert.equal(await game.locator('html').getAttribute('lang'),lang)
          if(lang==='zh-Hant'){
            assert.equal(await game.locator('#prizeLink').getAttribute('aria-disabled'),'true')
            await game.click('#freeLink')
            await game.waitForSelector('#race[data-state=ready]')
            assert.equal(new URL(game.url()).searchParams.get('from'),'game-center')
            await game.click('#go')
            await game.waitForSelector('#controls .safe')
            await game.locator('#controls .safe').first().click()
            await game.waitForFunction(()=>Number(document.querySelector('#earned').textContent)>=10)
            await game.waitForFunction(()=>window.SharkCoins.unlocked())
            await game.click('#pause')
            await game.click('#exit')
            await game.click('#prizeLink')
            await game.waitForSelector('#stage[data-renderer=webgl]')
            await game.waitForSelector('#splash',{state:'hidden'})
            assert.equal(await game.locator('#loadbar').getAttribute('aria-valuenow'),'100')
          }
          await game.close()
        }
      }
      await card.locator('.fav').click()
      await page.locator('[data-filter=favorites]').click()
      await card.waitFor({state:'visible'})
      assert.equal(await card.locator('.fav').getAttribute('aria-pressed'),'true')
      assert.deepEqual(problems,[])
      console.log('Game Center ready',width,skin||'default')
      await context.close()
    }
  }finally{await browser.close()}
}
