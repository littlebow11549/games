"""Shared task entry point. Only reviewed, staged library changes may be pushed."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
import library as lib


def run(*args):
    subprocess.run(args, cwd=lib.ROOT, check=True)


def git(*args):
    return lib.git(*args).decode().strip()


def default_head():
    # Never infer the publication target from the current local branch.
    urls = {git('remote', 'get-url', 'origin'), git('remote', 'get-url', '--push', 'origin')}
    if not all(re.fullmatch(r'(?:https://github\.com/|git@github\.com:)littlebow11549/games(?:\.git)?', u) for u in urls):
        raise ValueError('請核對技能庫 origin 的讀取和推送網址')
    result = git('ls-remote', '--symref', 'origin', 'HEAD')
    ref, sha = result.splitlines()
    if not ref.startswith('ref: refs/heads/'):
        raise ValueError('無法辨識預設分支')
    return ref.split()[1], sha.split()[0]


def start(query, roles):
    branch, sha = default_head()
    print(branch, sha, flush=True)
    if git('rev-parse', 'HEAD') != sha:
        raise ValueError('請從此版另開乾淨工作區，保留原工作區')
    if git('status','--porcelain'):
        raise ValueError('請先保留修改並另開乾淨工作區')
    run(sys.executable, 'game-library/library.py', 'find', query)
    import audio_sources
    if re.search(audio_sources.AUDIO, ' '.join([query, *roles]), re.I):
        audio_sources.report(query)
    for role in dict.fromkeys([*roles, 'game-character','game-scene','game-vfx','central-release']):
        run('node','tools/gate/department-skills.mjs',role,query)
    run('node','tools/gate/department-skills.mjs','--check')


def field(value):
    if not isinstance(value, str) or not value.strip() or re.search(r'[|\x00-\x1f]',value):
        raise ValueError('需提供單行且已去識別的內容')
    return value.strip()


def note(packet):
    """No file discovery or uploads. Use library.py add for licensed originals."""
    if set(packet) != {'id','code','date','title','tags','source','use','review','evidence'}:
        raise ValueError('收件欄位不符 GUIDE')
    code = field(packet['code'])
    if not re.fullmatch('[A-Z]+[0-9]+',code) or any(row[0]==code for row in lib.usage_rows()):
        raise ValueError('編號無效或重複')
    if set(packet['review']) != set(lib.GAMES):
        raise ValueError('逐作評估不完整')
    states, reasons = [], []
    for key, title in lib.GAMES.items():
        state, reason, trigger = map(field, packet['review'][key])
        if state not in lib.STATES:
            raise ValueError('未知採用狀態 '+state)
        states.append(state)
        reasons.append(f'{title} {reason}，{trigger}。')
    path = field(packet['evidence'])
    if not re.fullmatch('docs/handoffs/[0-9]{4}-[0-9]{2}-[0-9]{2}-library-[a-z0-9-]+[.]md',path) or path not in lib.staged():
        raise ValueError('先暫存去識別交接與驗證依據')
    record = {key:field(packet[key]) for key in ('id','date','source','title','tags','use')}
    record.update(status='筆記',file='',sha256='')
    lib.validate(record)
    if any(row[3]==record['id'] for row in lib.usage_rows()):
        raise ValueError('已有此收件')
    dest = lib.HERE/'records'/record['id']
    dest.mkdir(exist_ok=False)
    (dest/'record.json').write_text(lib.encode(record),encoding='utf-8')
    summary = ''.join(reasons)+f' [交接](../{path})'
    row = [code,record['title'],'-',record['id'],*states,summary]
    with lib.USAGE.open('a',encoding='utf-8') as f:
        f.write('| '+' | '.join(row)+' |\n')
    print('待檢閱並暫存',code,record['id'])


def scope(paths):
    for path in paths:
        if not (re.fullmatch(r'game-library/(?:[A-Za-z_]+[.](?:py|md)|catalog[.]json|records/[a-z0-9-]+/(?:record[.]json|asset[.][a-z0-9]+))',path) or
                path == '.claude/skills/game-library/SKILL.md' or
                re.fullmatch(r'docs/handoffs/\d{4}-\d{2}-\d{2}-library-[a-z0-9-]+\.md',path)):
            raise ValueError('非技能庫檔案 '+path)


def prepare():
    paths = git('diff','--cached','--name-only','--no-renames').splitlines()
    scope(paths)
    files = lib.staged()
    if any(path not in files for path in paths):
        raise ValueError('只能同步一般檔案')
    if not paths or git('diff','--name-only') or git('diff','--cached','--diff-filter=D','--name-only','--no-renames'):
        raise ValueError('需要獨立工作區及已檢閱的暫存變更，不自動刪檔或覆蓋修改')
    if git('diff','--cached','--diff-filter=M','--name-only','--','game-library/records/'):
        raise ValueError('修訂請新增收件，不改原件')
    run(sys.executable,'game-library/library.py','build')
    git('add','--','game-library/catalog.json','game-library/BROWSE.md')
    run(sys.executable,'game-library/library.py','check')
    run('node','tools/gate/department-skills.mjs','--check')
    run(sys.executable,'game-library/test_library.py')
    run('git','diff','--cached','--check')
    scope(git('diff','--cached','--name-only','--no-renames').splitlines())
    return git('write-tree')


def sync(message):
    ref, base = default_head()
    if git('rev-parse','HEAD') != base:
        raise ValueError('先以最新預設分支重新核對差異')
    tree = prepare()
    if default_head() != (ref,base) or git('write-tree') != tree:
        raise ValueError('版本已改變，重驗後再送')
    run('git','commit','-m',field(message))
    commit = git('rev-parse','HEAD')
    if git('rev-parse','HEAD^{tree}') != tree or git('show','-s','--format=%P',commit) != base:
        raise ValueError('提交與已檢查的版本不符')
    run('git','push','origin',commit+':'+ref)
    if default_head() != (ref,commit):
        raise ValueError('請逐檔確認遠端版本，勿強推')
    print('已回讀',ref,commit)


def main():
    parser=argparse.ArgumentParser()
    actions=parser.add_subparsers(dest='action',required=True)
    query=actions.add_parser('start')
    query.add_argument('query')
    query.add_argument('roles',nargs='*')
    actions.add_parser('note').add_argument('packet',type=Path)
    actions.add_parser('prepare')
    actions.add_parser('sync').add_argument('message')
    args=parser.parse_args()
    if args.action=='start':
        start(args.query,args.roles)
    elif args.action=='note':
        note(json.loads(args.packet.read_text(encoding='utf-8')))
    elif args.action=='prepare':
        print('已檢查暫存樹',prepare())
    else:
        sync(args.message)


if __name__=='__main__':
    try:
        main()
    except (ValueError,KeyError,OSError,subprocess.CalledProcessError) as e:
        sys.exit(str(e))
