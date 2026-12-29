"""Make a private game-centre build from the tracked runtime paths.

Run from the game's directory with the desired dist directory as the only argument.
The four other games stay at their existing production URLs. No access policy, credentials,
storyboards, tests, source images, or private reference media go in this build.
"""
from pathlib import Path
import re
import shutil
import sys

hub = Path(__file__).resolve().parents[2]
game = '05_skybound_riders'
dist = Path(sys.argv[1]).resolve()
if dist == hub or hub in dist.parents or dist in hub.parents:
    raise ValueError("Use a separate output directory outside this checkout.")
dist.mkdir(exist_ok=True, parents=True)


def copy(path):
    source = hub / path
    dst = dist / path
    dst.parent.mkdir(exist_ok=True, parents=True)
    if source.is_file():
        shutil.copyfile(source, dst)
    else:
        shutil.copytree(source, dst, dirs_exist_ok=True)


for path in ('index.html', 'assets/css/stage.css', 'assets/js/stage.js', 'assets/runtime/pic'):
    copy(path)
script = dist / 'assets/js/stage.js'
code = script.read_text()
for asset in sorted(set(re.findall(r"""['"](0[1-4]_[^'"]+/assets/runtime/pic/[^'"]+\.(?:webp|png))['"]""", code))):
    copy(asset)
if '--hub-only' in sys.argv:
    # A hub review can sit on a verified game build, without bundling work in progress.
    if not (dist / game / 'flight/index.html').is_file():
        raise ValueError('A complete flight build is required before --hub-only.')
else:
    for folder in ('index.html', 'assets/runtime', 'css', 'js', 'vendor', 'flight'):
        copy(f'{game}/{folder}')
# Only this isolated preview points the old game links at the public games collection.
host = 'https://littlebow11549.github.io/games/'
marker = ":g.folder+'/'+(READS_LANG"
assert code.count(marker) == 1
script.write_text(code.replace(marker, ":(g.folder==='05_skybound_riders'?'':'"+host+"')+g.folder+'/'+(READS_LANG"))
index = dist / 'index.html'
index.write_text(re.sub(r'href="(?=0[1-4]_)', 'href="'+host, index.read_text()))
files = [p for p in dist.rglob('*') if p.is_file()]
assert not any({'source','records','_alternate','.git','tests','tools'}.intersection(p.relative_to(dist).parts) for p in files)
assert max(p.stat().st_size for p in files)<25*1024*1024
print(len(files), 'files', sum(p.stat().st_size for p in files), 'bytes')
