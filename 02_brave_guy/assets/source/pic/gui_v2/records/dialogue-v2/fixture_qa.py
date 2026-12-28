from playwright.sync_api import sync_playwright
from pathlib import Path
import json
ROOT=Path(__file__).parent
# Fixture uses existing CSS files + live selector structure, no real game JS or save data.
links=['game','ui-art','menu-art','panel-art','overlay-art','feedback-art','hud-art','transform-art','system-art','cinematics','opening','comic-polish','menu-layout','controls-layout','ui-layers','secret-toggle','playable-roster','character-art','game-typography','dialogue-paper','impact-dialogue','orientation-gate','short-landscape','ui-comic','dialogue-v2']
head='<!doctype html><html lang="zh-Hant" data-ui="new" data-dialogue-v2="true"><head><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1">'+''.join(f'<link rel=stylesheet href="css/{l}.css">' for l in links)+'<style>html{--safe-l:0px;--safe-r:0px;--safe-t:0px;--safe-b:0px}#fixture{position:relative;width:100vw;height:100vh}</style></head><body class="game-art">'
story='<div id="dialog" class="dialog {extra}" data-who="{who}"><div class="dlg-box dialogue-paper"><b id="dlg-name" {hidden}>小天使</b><p id="dlg-text">{copy}</p><span class="dlg-next">▼</span><button id="dlg-skip">跳過</button></div></div>'
long='The story and your moves start over, and you earn the moves back as you go. Cleared stages stay unlocked in the stage list.'
native='<dialog id="{id}" open><h2>{title}</h2><p>{copy}</p><div class="reset-actions"><button id="restart-cancel">Not now</button><button id="restart-confirm">Start from the prologue</button></div></dialog>'
cards={
'story-hero':(story.format(extra='',who='hero',hidden='',copy=long),'#dialog .dlg-box','::before','frame_story_hero.png'),
'story-angel':(story.format(extra='',who='angel',hidden='',copy=long),'#dialog .dlg-box','::before','frame_story_angel.png'),
'story-enemy':(story.format(extra='',who='other',hidden='',copy=long),'#dialog .dlg-box','::before','frame_story_enemy.png'),
'narration':(story.format(extra='narration',who='',hidden='hidden',copy=long),'#dialog .dlg-box','::before','frame_narration.png'),
'transform':(story.format(extra='stars',who='hero',hidden='',copy=long),'#dialog .dlg-box','::before','frame_story_hero.png'),
'opening':('<section id="opening" class="overlay" data-scene="angel"><article class="dialogue-paper"><small>PROLOGUE</small><h1>Always saying “It’s fine”</h1><p>'+long+'</p></article></section>','#opening article','::before','frame_story_angel.png'),
'cinema':('<section id="cinema" data-dialogue-tone="normal" data-speaker="boss"><div class="cinema-caption dialogue-paper"><h2 class="cinema-name">Boss</h2><p>'+long+'</p></div></section>','#cinema .dialogue-paper','::before','frame_story_enemy.png'),
'impact':('<section id="cinema" data-dialogue-tone="impact" data-speaker="boss"><div class="cinema-caption dialogue-paper"><h2 class="cinema-name">Boss</h2><p>Stand your ground!</p></div></section>','#cinema .cinema-caption p','::before','impact_burst.png'),
'battle-shout':('<div id="world-ui"><div class="dmg shout battle-shout" style="--shout-width:230px;left:50%;top:50%">Stand your ground!</div></div>','#world-ui .battle-shout','::before','impact_burst.png'),
'player':('<div id="world-ui"><div class="taunt hero character-speech" data-speaker="nightmare" style="left:50%;top:50%">I have been trying my best!</div></div>','#world-ui .taunt','','bubble_nightmare.png'),
'enemy':('<div id="world-ui"><div class="taunt" style="left:50%;top:50%">You can’t hit me!</div></div>','#world-ui .taunt','','bubble_enemy.png'),
'scared':('<div id="world-ui"><div class="taunt scared" style="left:50%;top:50%">I’m just passing by.</div></div>','#world-ui .taunt','','bubble_scared.png'),
'support':('<div id="angel-bubble" class="bubble" data-support="student" style="left:50%;top:50%"><span class="support-label">Companion</span><span class="support-line">The red circles mean dodge.</span></div>','#angel-bubble','','bubble_guest.png'),
'menu':('<div id="overlay" class="overlay menu"><div class="card"><div id="menu-bubble">Messier than I expected.</div></div></div>','#menu-bubble','','bubble_menu.png'),
'coach':('<p id="coach" style="left:10px;top:30%">Stay outside the attack marker!</p>','#coach','','bubble_hint.png'),
'backup':('<div class="art-bubble">Hi there!</div>','.art-bubble','','bubble_hero.png'),
'pause':('<div id="pause-menu" class="overlay pause"><div class="card"><h1>Pause</h1><details id="pm-guide"><summary>Controls</summary><p>'+long+'</p></details><button id="pm-resume">Continue</button><button id="pm-menu" class="ghost">Return</button></div></div>','#pause-menu .card','','panel_pause.png'),
'result-win':('<div id="overlay" class="overlay result" data-outcome="victory"><div class="card"><h1>Stage clear</h1><p id="ov-text">Best time</p><button id="ov-next">Next</button></div></div>','#overlay .card','','panel_result_win.png'),
'result-lose':('<div id="overlay" class="overlay result" data-outcome="defeat"><div class="card"><h1>Defeat</h1><p id="ov-text">Try again</p><button id="ov-btn">Retry</button></div></div>','#overlay .card','','panel_result_lose.png'),
'roster':('<dialog id="roster-picker" open><h2>Choose a hero</h2><p>Choose a character.</p><div class="roster-cards"></div><button class="roster-cancel">Return</button></dialog>','#roster-picker','','panel_roster.png'),
'unlock':('<dialog id="unlock-dialog" open><div class="secret-angel"><span class="roster-face"></span><div><b>Unlocked</b><p id="unlock-message">'+long+'</p></div></div><div class="secret-choices"><button>Let’s go!</button></div></dialog>','#unlock-dialog','','panel_unlock.png'),
'secret':('<dialog id="secret-dialog" open><div class="secret-angel"><div class="secret-expression"></div><div><b>Little Angel</b><p>Are you ready?</p></div></div><div class="secret-choices"><button id="secret-no">No</button><button id="secret-yes">Yes</button></div></dialog>','#secret-dialog','','panel_secret.png'),
'restart':(native.format(id='restart-journey',title='Start over?',copy=long),'#restart-journey','','panel_restart.png'),
'reset':(native.format(id='reset-progress',title='Clear all progress?',copy='Deletes cleared stages, unlocked moves, story history and all stage/campaign records on this device. This cannot be undone. Language, sound and graphics settings are preserved.'),'#reset-progress','','panel_reset.png'),
'orientation':('<dialog id="portrait-gate" open><div class="portrait-gate-inner"><svg viewBox="0 0 64 64"><rect x="18" y="12" width="28" height="44"/></svg><h2 id="portrait-gate-title">Rotate your device</h2><p id="portrait-gate-copy">Use portrait orientation.</p></div></dialog>','#portrait-gate .portrait-gate-inner','','panel_orientation.png')
}
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,568),(390,844),(740,360),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h})
  for name,(markup,selector,pseudo,asset) in cards.items():
   f=ROOT/'fixture.html';f.write_text(head+markup+"</body></html>")
   page.goto(f.as_uri(),wait_until='domcontentloaded')
   data=page.locator(selector).evaluate('''(el,pseudo)=>{const cs=getComputedStyle(el,pseudo||null);let r=el.getBoundingClientRect();return{asset:cs.borderImageSource+' '+cs.backgroundImage,w:r.width,h:r.height,x:r.x,y:r.y,overflow:el.scrollWidth-el.clientWidth,display:cs.display}}''',pseudo)
   results.append({'case':name,'viewport':[w,h],'asset_match':asset in data['asset'],'visible_box':data['w']>0 and data['h']>0,'horizontal_overflow':data['overflow'], 'within_view': data['x']>=-1 and data['x']+data['w']<=w+1,'data':data})
  page.close()
 browser.close()
print('fixture cases',len(results),'asset pass',sum(x['asset_match'] for x in results),'visible',sum(x['visible_box'] for x in results))
print('asset mismatch',[(x['case'],x['viewport'],x['data']['asset']) for x in results if not x['asset_match']])
print('width overflow',[(x['case'],x['viewport'],x['horizontal_overflow'],x['data']['w']) for x in results if x['horizontal_overflow']>3][:35])
(ROOT.parent/'delivery/records/dialogue-v2/fixture_qa.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
