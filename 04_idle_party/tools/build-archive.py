"""Build public, pixel-verified excerpts from the private source folder."""
import concurrent.futures
import hashlib
import io
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

BASE = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1])
RECORDS = BASE / 'assets/records'
OUTPUT = BASE / 'assets/runtime/pic/archive'
OUTPUT.mkdir(parents=True, exist_ok=True)

# Each four-digit value is the reviewed x/y focal point in percent of the source.
# Stable intake IDs progress across each row. Excerpts always use native pixels.
FOCI = """
2416 1524 4114 2814 2627 1920 2717 2442 2813 2528
4721 3612 2014 5447 2024 2424 1715 1819 1719 5322
1823 2010 2315 3214 5142 1515 2518 1719 3918 2219
1719 1713 1522 2118 1612 5052 2720 5041 5149 2420
4316 1716 1923 6132 2223 1716 2428 2915 2621 3324
1621 2418 2921 2420 2517 1916 7828 2622 1714 2320
5634 5026 5028 4628 2428 5021 3920 3120 2519 2124
2826 1816 1622 2824 5030 3518 5036 1917 2410 4133
2021 5030 2421 2913 2021 5127 1818 1723 6221 4823
4922 1824 3412 2827 1816 5023 2125 2717 2820 2314
2315 2214 2626 5028 4931 1919 1815 3122 2526 2520
5028 5118 3223 2218 2023 2025 2425 2018 4943 5026
1814 1727 1822 2517 4323 7528 5032 2917 1825 5023
5023 2011 2525 2017 2821 5029 4227 5034 2126 1816
2214 1812 1729 1822 5026 2123 5019 2622 2116 5031
3712 4918 2314 2018 5628 2422 1923 2512 5031 2226
5020 4931 1922 5033 1722 2216 4918 3230 1718 5036
5030 4928 3513 4918 4236 3632 1724 5030 2717 1919
1926 2617 2922 2018 2124 2614 4933 2814 2717 1533
1923 2622 4930 5032 1821 2215 2828 3015 1726 2025
2716 2018 2227 1724 2316 1916 1716 1924 2026 1824
1718 2125 2025 1823 1923 1819 2218 1925 2024 2023
2124 1616 1817 2026 2118 2217 2023 2023 2225 2125
2125 2523 2024 1919 2523 2618 3232 2315 5027 3726
1921 5127 1726 2422 3416 5114 3529 4132 1923 1712
2235 2717 1624 2417 3018 1913 3018 2225 3117 3431
5031 5040 3025 2724 2018 1826 4526 5128 2423 2212
1716 2013 2524 1724 2624 2815 1922 2117 2111
""".split()

def rows(path):
    for line in path.read_text().splitlines():
        cells = [cell.strip() for cell in line.strip('|').split('|')]
        if cells[0].isdigit():
            yield cells

first = {int(row[0]): row for row in rows(BASE / 'CHARACTERS.md') if len(row) == 5}
later = {int(row[0]): row[2] for row in rows(RECORDS / 'idle_party_visual-index.md')}
special = {64, 77, 90, 126}
grade = re.compile(r'(?<![A-Za-z])(?:RAINBOW|SSR|UR|SR|R|N)(?![A-Za-z])')
source_files = json.loads((RECORDS / 'idle_party_source-inventory.json').read_text())['files']
assert len(source_files) == len(FOCI) == len(first) + len(later)
assert {int(f['id']) for f in source_files} == set(range(1, len(FOCI) + 1))

def catalog(item):
    n = int(item['id'])
    if n in first:
        _, _, title, rarity, note = first[n]
        found = grade.search(rarity)
        if title == '未署名':
            title = note.split('。')[0]
        key = title.split('（')[0]
    else:
        label = later[n]
        found = grade.search(label)
        title = grade.sub('', label).strip().replace(' ／', '／')
        key = title.split('／')[0]
        note = ''
    text = title + note
    if item['media_type'] == 'video':
        kind = '短片'
    elif n in special:
        kind = '設計資料'
    elif any(word in text for word in ('分鏡', '連續畫面', '／奧義', '／招式', '招式原畫', '雙人招式')):
        kind = '招式與分鏡'
    elif '原畫' in title or n in {3, 20, 62, 193}:
        kind = '原畫'
    else:
        kind = '角色設定'
    if kind in {'短片', '設計資料'} or any(s in key for s in ('原畫', '設定', '分鏡', '展示', '降臨')):
        key = ''
    return [n, title, kind, found.group() if found else '', note, key]

def private_frame(path, seconds):
    process = subprocess.run(['ffmpeg', '-loglevel', 'error', '-threads', '1',
                              '-ss', str(seconds), '-i', str(path), '-frames:v', '1',
                              '-threads', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'],
                             check=True, stdout=subprocess.PIPE)
    return Image.open(io.BytesIO(process.stdout))

def produce(item):
    n = int(item['id'])
    path = SOURCE / item['original_name']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == item['sha256'], n
    focus = FOCI[n - 1]
    frames = [2, 5, 8] if item['media_type'] == 'video' else [None]
    for index, seconds in enumerate(frames):
        with (private_frame(path, seconds) if seconds else Image.open(path)) as original:
            w, h = original.size
            side = min(288, w // 2, h // 2)
            x = max(0, min(w - side, round(w * int(focus[:2]) / 100 - side / 2)))
            y = max(0, min(h - side, round(h * int(focus[2:]) / 100 - side / 2)))
            crop = original.crop((x, y, x + side, y + side)).convert('RGB')
            suffix = '-' + str(index) if index else ''
            output = OUTPUT / f'idle_party_folio{n:03}{suffix}.webp'
            crop.save(output, lossless=True, method=2)
            with Image.open(output) as saved:
                assert saved.convert('RGB').tobytes() == crop.tobytes(), output
    return catalog(item)

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    items = list(pool.map(produce, source_files))
js = '// Generated by tools/build-archive.py from the two reviewed source indexes.\n'
js += 'export const RECORDS = [\n'
js += ',\n'.join('  ' + json.dumps(row, ensure_ascii=False) for row in items) + '\n];\n'
(BASE / 'js/archive-data.js').write_text(js)
print(f'{len(items)} source records, {len(list(OUTPUT.glob("*.webp")))} verified crops')
