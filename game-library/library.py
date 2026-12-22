"""Build the library from the Git index, or search the published catalog offline."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import sys
from datetime import date
from io import BytesIO
from zipfile import ZipFile
from urllib.parse import quote, urlsplit
from html import escape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DOC = 'docs/GAME_DEV_PROCESS.md'
INDEX = HERE / 'catalog.json'
BROWSE = HERE / 'BROWSE.md'
PREFIX = 'game-library/records/'
TERMS = {
    '場景 地圖 地形 遠征 鏡頭 構圖': 'camera-systems level-design scene-review threejs-scene-setup godot-voxel recast-navigation',
    '特效 戰鬥 打擊 命中 粒子 副本': 'effekseer threejs-aaa-vfx-builder game-feel phaser-particles threejs-gameplay-systems',
    '光影 材質 光照 渲染 貼圖': 'threejs-materials-lighting threejs-aaa-graphics-builder scene-review',
    '角色 動畫 動作 骨架 走路 圖集 立繪': 'ozz-animation sprite-forge phaser-animations create-game-assets pixel-art-sprites',
    '介面 按鈕 排版 抽卡 字體 直式 手機': 'threejs-game-ui-designer phaser-scale-and-responsive phaser-text-and-bitmaptext',
    '音效 音樂 配樂': 'phaser-audio-and-sound threejs-audio-generator',
    '驗收 效能 優化 幀率': 'scene-review threejs-qa-release threejs-debug-profiler performance-optimization',
    '企劃 交接 新作 新遊戲 歸檔 技能庫': 'game-library game-workflow threejs-game-director',
}
GAMES = {'01_memory_crash':'記憶水晶','02_brave_guy':'勇氣超人','03_endless_war':'無盡之戰','04_idle_party':'星之旅途'}
EXTRA = ('game-dev-skills','department-skills','brave-guy-walk-route-perspective','brave-guy-battle-fx',
         'game02-music-v3-rock','star-journey-expeditions','scene-review')
FACTORY = {
    'character-factory':'角色 全流程 管線',
    'character-design':'角色設計 造型 Tripo 建模',
    'character-rig':'骨架 綁骨 變形 GLB Blender',
    'character-clips':'角色動作 動畫 攻擊 行走 接地',
    'character-engine':'引擎 匯出 LOD FBX 遊戲',
    'character-review':'動作驗收 檢查 鏡頭',
    'character-show':'群戲 多角色 展示 戰鬥',
}
SOURCES = {
    'sprite-forge':'tdimino/claude-code-minoan','game-engine':'github/awesome-copilot',
    'game-art':'sickn33/agentic-awesome-skills','web-games':'sickn33/agentic-awesome-skills',
    'pixel-art-sprites':'omer-metin/skills-for-antigravity','effekseer':'effekseer/EffekseerForWebGL',
    'ozz-animation':'guillaumeblanc/ozz-animation','recast-navigation':'recastnavigation/recastnavigation',
    'godot-voxel':'Zylann/godot_voxel','scene-review':'0xCodez/astra-3d-studio',
}


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def staged():
    paths = {}
    for item in git('ls-files', '--stage', '-z').decode().split('\0'):
        if not item:
            continue
        meta, path = item.split('\t', 1)
        mode, oid, stage = meta.split()
        if stage != '0':
            raise ValueError('Resolve Git conflicts first')
        if mode in ('100644','100755'):
            paths[path] = oid
    return paths


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + '\n'


def validate(record):
    if set(record) != {'id','date','title','source','use','tags','status','file','sha256'}:
        raise ValueError('Unexpected record fields')
    if not re.fullmatch('[a-z0-9][a-z0-9-]{1,79}',record['id']):
        raise ValueError('Invalid ID')
    if record['status'] not in ('原件','筆記','待補原件'):
        raise ValueError('Invalid status')
    if not all(isinstance(v,str) and v.strip() and not re.search(r'[\x00-\x1f]',v)
               for k,v in record.items() if k not in ('file','sha256')):
        raise ValueError('Single line fields required')
    date.fromisoformat(record['date'])
    source = record['source']
    if '://' in source:
        url = urlsplit(source)
        if (url.scheme!='https' or not url.hostname or url.username or url.password or
            url.query or url.fragment or re.search(r'\s',source)):
            raise ValueError('Use one public HTTPS URL without query, credentials or fragment')
    if record['file']:
        if not re.fullmatch(r'asset\.[a-z0-9]{1,10}',record['file']) or not re.fullmatch('[a-f0-9]{64}',record['sha256']):
            raise ValueError('Invalid archive name or checksum')
    elif record['status']=='原件' or record['sha256']:
        raise ValueError('Original requires a file')


def add(args, dest=HERE/'records'):
    data = args.file.read_bytes() if args.file else None
    ext = args.file.suffix.lower() if args.file else ''
    if data is not None and (not data or len(data)>90*1024*1024 or ext not in
        '.png .jpg .jpeg .gif .webp .avif .mp4 .mov .webm .pdf .wav .ogg .mp3 .glb .json .md .txt .zip'.split()):
        raise ValueError('Review type and size before archiving')
    record = {k:getattr(args,k) for k in ('id','date','title','source','use','tags','status')}
    record.update(file='asset'+ext if data is not None else '',
                  sha256=hashlib.sha256(data).hexdigest() if data is not None else '')
    validate(record)
    folder = dest / args.id
    folder.mkdir(parents=True, exist_ok=False)
    if data is not None:
        (folder / record['file']).write_bytes(data)
    (folder/'record.json').write_text(encode(record),encoding='utf-8')
    print(folder)


def generate():
    files = staged()
    def read(path):
        return git('cat-file','blob',files[path]).decode()
    roles = {}
    table = read(DOC).split('<a id="department-skills"></a>')[1].split('\n### 3.3')[0]
    for line in table.splitlines():
        if re.match(r'^\| [①-⑭審冊] \|',line):
            parts=line.split('|')
            for key in set(re.findall(r'`([a-z0-9:-]+)`',parts[4]+parts[5])):
                roles.setdefault(key,[]).append(parts[2].strip())
    skills, examples, materials = [], [], []
    claimed=set()
    for path,oid in sorted(files.items()):
        p=Path(path)
        row={'path':path,'git':oid}
        if re.fullmatch(r'\.claude/skills/[^/]+/SKILL\.md',path) or path=='tools/scene-review/SKILL.md':
            key=p.parent.name
            if key not in roles:
                raise ValueError('未分配技能 '+key)
            src=str(p.with_name('SOURCE.txt'))
            origin=read(src).strip() if src in files else ''
            repo=SOURCES.get(key)
            if not origin and not repo and key.startswith(('phaser-','threejs-')):
                repo='phaserjs/phaser' if key.startswith('phaser-') else 'majidmanzarpour/threejs-game-skills'
            origin=origin or ('https://github.com/'+repo if repo else '專案內建或自編')
            tags=' '.join(k for k,v in TERMS.items() if key in v.split())
            skills.append(dict(row,name=key,roles=roles[key],source=origin,tags=tags))
        elif path.startswith(PREFIX) and p.name=='record.json':
            record=json.loads(read(path))
            validate(record)
            if path!=PREFIX+record['id']+'/record.json':
                raise ValueError('Wrong record ID '+path)
            claimed.add(path)
            if record['file']:
                asset=str(p.with_name(record['file']))
                if asset not in files or hashlib.sha256(git('cat-file','blob',files[asset])).hexdigest()!=record['sha256']:
                    raise ValueError('Missing or altered original '+asset)
                claimed.add(asset)
                row.update(asset=asset)
            examples.append(dict(row,**record))
        elif ('/pic/reference/' in path or path.startswith(('docs/references/','docs/art-requests/ref/'))
              or re.search(r'(/assets/records/.*(_refs_|reference)|/assets/.*[-_]user\.|model-reference)',path)
              or (path.startswith('docs/handoffs/') and path.endswith(tuple(k+'.md' for k in EXTRA)))):
            title=p.name
            if p.suffix=='.md':
                title=next((s[2:] for s in read(path).splitlines() if s.startswith('# ')),title)
            materials.append(dict(row,title=title,game=GAMES.get(p.parts[0],p.parts[0] if p.parts[0]!='docs' else '共用')))
    origin = {r['id']:r for r in examples}['character-factory-skills']
    source_dir='game-library/sources/character-factory/'
    with ZipFile(BytesIO(git('cat-file','blob',files[origin['asset']]))) as bundle:
        if git('cat-file','blob',files[source_dir+'LICENSE'])!=bundle.read('LICENSE'):
            raise ValueError('Missing or changed MIT license')
        for key,tags in FACTORY.items():
            path=source_dir+key+'.md'
            original='plugins/character-factory/skills/'+key+'/SKILL.md'
            if git('cat-file','blob',files[path])!=bundle.read(original):
                raise ValueError('Upstream copy changed: '+path)
            materials.append(dict(path=path,git=files[path],game='共用',title=key,tags=tags,role='game-character'))
    unclaimed={k for k in files if k.startswith(PREFIX)}-claimed
    if unclaimed:
        raise ValueError('缺少歸檔記錄 '+str(sorted(unclaimed)))
    if len(skills)!=len({s['name'] for s in skills}):
        raise ValueError('Duplicate skill key')
    return {'schema':1,'skills':skills,'records':examples,'references':materials}


def search(catalog, query):
    q=query.casefold()
    tokens=re.findall(r'[a-z0-9]+|[一-鿿]+',q)
    words=set(tokens)
    for item in catalog['records']:
        words.update(tag for tag in item['tags'].casefold().split() if len(tag)>1 and tag in q)
    for group in [*TERMS,*GAMES.values()]:
        words.update(w for w in group.split() if w in q)
    for section in ('skills','records','references'):
        hits=[]
        for item in catalog[section]:
            label=item.get('name') or item['title']
            fields=' '.join(str(item.get(f,'')) for f in ('name','title','tags','source','use','game','id','roles','path')).casefold()
            score=sum((5 if w in label.casefold() else 1) for w in words if w in fields)
            if q in fields:
                score+=8
            if score:
                hits.append((score,label,item))
        for _,label,item in sorted(hits,key=lambda t:(-t[0],t[1]))[:8]:
            print(label, item.get('status',''), '→',item.get('asset',item['path']))


def browse(catalog):
    def link(label,path):
        title=escape(label).replace('[','&#91;').replace(']','&#93;').replace('|','&#124;')
        return f'[{title}](../{quote(path)})'
    lines=['# 共用遊戲技能庫目錄','', '[查閱與收件](GUIDE.md) · [索引資料](catalog.json)','',
           '## 玩家範例與研究來源','']
    for item in catalog['records']:
        entry=link(item['title'],item['path'])
        asset=' · '+link('下載',item['asset']) if 'asset' in item else ''
        lines.append(f"- {entry} · {item['status']}{asset}")
    lines.extend(['','## 部門技能','','| 技能 | 適用部門 |','|---|---|'])
    for item in catalog['skills']:
        lines.append('| '+link(item['name'],item['path'])+' | '+', '.join(item['roles'])+' |')
    for category in sorted({x['game'] for x in catalog['references']}):
        lines.extend(['','## '+category+'參考資料',''])
        for item in catalog['references']:
            if item['game']==category:
                lines.append('- '+link(item['title'],item['path']))
    return ('\n'.join(lines)+'\n').encode()


def main():
    cli=argparse.ArgumentParser()
    actions=cli.add_subparsers(dest='action',required=True)
    for action in ('build','check'):
        actions.add_parser(action)
    actions.add_parser('find').add_argument('query')
    intake=actions.add_parser('add')
    for field in ('id','date','source','title','use','tags','status'):
        intake.add_argument('--'+field,required=True)
    intake.add_argument('--file',type=Path)
    args=cli.parse_args()
    if args.action=='add':
        return add(args)
    if args.action=='find':
        return search(json.loads(INDEX.read_text(encoding='utf-8')),args.query)
    catalog=generate()
    data=encode(catalog).encode()
    if args.action=='build':
        INDEX.write_bytes(data)
        BROWSE.write_bytes(browse(catalog))
    elif INDEX.read_bytes()!=data or git('show',':game-library/catalog.json')!=data:
        raise ValueError('索引過期，請先暫存來源，重新 build 並暫存 catalog.json')
    if args.action=='check':
        if BROWSE.read_bytes()!=browse(catalog) or git('show',':game-library/BROWSE.md')!=browse(catalog):
            raise ValueError('目錄與暫存資料不一致')
        for item in [*catalog['skills'],*catalog['records'],*catalog['references']]:
            if item['path'].startswith('game-library/') and not (ROOT/item['path']).is_file():
                raise ValueError('Missing local file: '+item['path'])
        if git('diff','--name-only','--','game-library','tools/scene-review','.claude/skills',DOC):
            raise ValueError('有未暫存的技能庫修改')
        if git('ls-files','--others','--exclude-standard','--','game-library/records','.claude/skills'):
            raise ValueError('有未加入 Git 的收件或技能')
    print(' / '.join(f'{k} {len(v)}' for k,v in catalog.items() if k!='schema'))


if __name__=='__main__':
    try:
        main()
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as e:
        sys.exit(str(e))
