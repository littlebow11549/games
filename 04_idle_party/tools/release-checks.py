"""Release checks for the game plan, original art, playable audio, field load and entry links."""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess
import sys

root=Path(__file__).resolve().parents[1]
docs=root.parent/'docs'
def read(path):
    return (root/path).read_text(encoding='utf-8')

def records(group):
    return json.loads(read('assets/records/idle_party_'+group+'.json'))['sheets']

def plan():
    plan=read('PLAN.md')
    tasks=read(docs/'handoffs/2026-12-15-star-journey-tasks.md').split('## 2026-12-21 R6.2 發行')[0]
    for key in ('17d-5','13b-2','13b-3','25-5','25-6','10a-3','10a-4','10a-3a','19g-1'):
        assert key in plan and len(re.findall(r'\b'+key+r'\b',tasks))==1,key
    ui=read('UI_GUIDELINE.md')
    rate=re.search(r'COINS_PER_STONE = (\d+)',read('js/shop.js'))[1]
    assert '1 星石可單向換 '+rate+' 金幣' in ui
    for label in ['指定升級','一鍵升級','隊伍平均升級','兌換並升級']:
        assert label in ui and label in read('js/party-ui.js')+read('js/training-plan-ui.js'),label

def artwork():
    from PIL import Image,ImageChops
    seen=set()
    for group in ('expedition-25e','monsters-art10'):
        for sheet in records(group):
            master=root/(sheet.get('source') or sheet['path'])
            assert sha256(master.read_bytes()).hexdigest()==sheet['sha256'] and sheet['prompt']
            source=Image.open(master).convert('RGBA')
            for item in sheet.get('sprites',sheet.get('cells')):
                if 'box' in item:
                    w,h,x,y=map(int,re.fullmatch(r'(\d+)x(\d+)\+(\d+)\+(\d+)',item['box']).groups())
                    dest=root/'assets/runtime/pic'/group/(item['id']+'.webp')
                else:
                    x,y,w,h=item['cropXYWH']
                    dest=root/item['path']
                assert dest not in seen
                seen.add(dest)
                expected=source.crop((x,y,x+w,y+h))
                with Image.open(dest) as frame:
                    diff=ImageChops.difference(expected,frame.convert('RGBA'))
                    assert all(not channel.getbbox() for channel in diff.split()),dest
    assert len(seen)==46

def audio():
    tracks=re.findall(r"'([\w/-]+\.mp3)'",read('js/music.js'))
    stems=re.findall(r":'([\w-]+)'",read('js/reveal-cues.js').split('};')[0])
    assert len(set(tracks))==7 and len(set(stems))==5
    for name in tracks+['star-gate-score/'+s+'.mp3' for s in stems]:
        path=root/'assets/runtime/audio'/name
        samples=subprocess.check_output(['ffmpeg','-nostdin','-loglevel','error','-xerror','-i',str(path),
            '-ar','8000','-ac','1','-f','s16le','-'])
        assert len(samples)>800 and any(samples),name

def loading():
    # A cold encounter needs a district, deck, scenery marker and one monster.
    from PIL import Image
    groups={}
    for sheet in records('expedition-25e'):
        for cell in sheet['cells']:
            groups.setdefault(cell['role'],[]).append(root/cell['path'])
    groups['enemy']=list((root/'assets/runtime/pic/monsters-art10').glob('*.webp'))
    assert {k:len(v) for k,v in groups.items()}==dict(sky=10,paving=2,marker=4,enemy=30)
    for files in groups.values():
        for f in files:
            with Image.open(f) as image:
                image.load()
                assert image.format=='WEBP' and max(image.size)<=640,f
    largest=sum(max(p.stat().st_size for p in files) for files in groups.values())
    assert largest<=3*1024*1024,largest
    print('Maximum combined texture bytes per encounter',largest)

def release():
    page=read('index.html')
    version=re.search('name="application-version" content="[^"]+-(R[0-9.]+)"',page)[1]
    assert '星之旅途 · '+version in page and version+' 沿用' in read('js/device-registration.js')
    assert version in read('UI_GUIDELINE.md').splitlines()[0]
    assert 'href="04_idle_party/"' in read('../index.html')
    entry=re.search(r'src="js/gm-entry.js\?v=([^"]+)"',page)[1]
    assert 'app.js?v='+entry in read('js/gm-entry.js')
    for name in ['session','model','party-ui','shop','shop-ui','training-plan-ui','transaction-confirm']:
        assert name+'.js?v='+entry in read('js/app.js') and (root/'js'/(name+'.js')).is_file(),name
    for file in ['session','shop-ui','model']:
        assert 'shop.js?v='+entry in read('js/'+file+'.js')
    assert 'css/training-plan.css?v='+entry in page
    assert 'css/equipment.css?v='+entry in page
    assert 'js/gate-codex.js?v='+entry in page
    for name in ['app','session','model','arsenal-ui']:
        assert 'bag.js?v='+entry in read('js/'+name+'.js'),name
    assert 'arsenal-ui.js?v='+entry in read('js/app.js')
    handoff=re.search(r'\]\((handoffs/[^)]+)\)',read(docs/'HANDOFF.md'))[1]
    assert version in read(docs/handoff) and '貼到新對話' in read(docs/handoff)

if __name__=='__main__':
    checks={fn.__name__:fn for fn in [plan,artwork,audio,loading,release]}
    checks[sys.argv[1]]()
    print('PASS',sys.argv[1])
