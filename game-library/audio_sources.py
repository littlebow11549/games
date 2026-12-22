"""Read-only sound inventory. No checkout, upload, playback or download."""
from pathlib import Path
import os
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
FORMATS = {'.mp3', '.wav', '.ogg', '.m4a', '.flac', '.opus', '.aac', '.aiff', '.aif', '.caf', '.webm'}
GAMES = ('01_memory_crash', '02_brave_guy', '03_endless_war')
AUDIO = r'音效|聲音|声音|音訊|音频|音樂|音乐|配音|配樂|配乐|狗叫|腳步|聽感|試聽|audio|sounds?|sfx|bgm|music|voice|foley'


def tracked(repo, *roots):
    if not (repo / '.git').exists():
        return None
    result = subprocess.run(['git', 'ls-tree', '-rz', '--name-only', 'HEAD', '--', *roots],
                            cwd=repo, capture_output=True)
    if result.returncode:
        return None
    return [Path(os.fsdecode(p)) for p in result.stdout.split(b'\0') if p]


def inventory():
    drive = Path(os.environ.get('GAME_SOUND_DIR') or '~/Library/Mobile Documents/com~apple~CloudDocs/sound').expanduser()
    try:
        local = [p.relative_to(drive) for p in drive.rglob('*') if p.suffix.lower() in FORMATS and not p.is_symlink() and p.is_file()] if drive.is_dir() else None
    except OSError:
        local = None
    yield 'iCloud Drive/sound', local
    for game in GAMES:
        yield game, tracked(ROOT, game + '/assets/source/sfx')
    cms = Path(os.environ.get('CMS_SYSTEM_DIR') or ROOT.parent / 'cms_system').expanduser()
    paths = tracked(cms, 'event')
    yield 'CMS event/*/assets/sounds', None if paths is None else [p for p in paths if p.parts[2:4] == ('assets','sounds')]


def report(query, full=False):
    words = [s for s in re.split(r'[\s,，、/]+', query.casefold()) if len(s)>1]
    for label, paths in inventory():
        if paths is None:
            print(label, '未掛載或無法讀取，續查其餘來源')
            continue
        paths = sorted(p.as_posix() for p in paths if p.suffix.lower() in FORMATS)
        hits = [p for p in paths if any(w in p.casefold() for w in words)]
        print(label, len(paths), '個音檔，檔名命中', len(hits))
        for path in (paths if full else hits[:10]):
            print('  ', repr(path))
    print('依 E32 複查原稿、歷史用法、重複項與授權，按 E17 對時試聽。僅列檔名無法確認聽感。')


if __name__ == '__main__':
    report(' '.join(sys.argv[1:]), '--all' in sys.argv)
