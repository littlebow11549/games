"""Run after tests/altitude.cjs with the same observer and SR_OFF=1.
python tests/urban-altitude.py /r8/altitude /candidate/altitude
Requires Pillow. The optional dry/sea capture counts only the intersection
where the ocean originally covered the terrain and depth bias reveals it.
"""
import json
import math
import sys
from pathlib import Path
from PIL import Image, ImageChops


def rgb(path):
    with Image.open(path) as img:
        return img.convert('RGB')


def delta(a, b):
    r, g, blue = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), blue)


def water_overlap(folder, key):
    bare = rgb(folder / f'{key}-off.png')
    dry = rgb(folder / f'{key}-dry.png')
    sea = rgb(folder / f'{key}-sea.png')
    biased = rgb(folder / f'{key}-far.png')
    visible = delta(bare, dry).point(lambda x: 255 if x > 5 else 0)
    ocean = delta(bare, sea).point(lambda x: 255 if x <= 2 else 0)
    land = delta(dry, biased).point(lambda x: 255 if x <= 2 else 0)
    match = ImageChops.darker(visible, ImageChops.darker(ocean, land))
    return match.histogram()[255]


def skyline(folder, row):
    # This diagnostic is only for the 390x844 Shanghai departure at 125 m/s.
    # Locate the far water/sky boundary under a level bank. Take a generous
    # interval to include the angled edge of the land plane and ridge bases.
    x, y, z, w = row['angle']
    assert abs(x*y + z*w) < .001
    focal = 422 / math.tan(math.radians(80.5*.5))
    distance = 26700
    projected = (2*(y*z-x*w)-row['camera'][1]/distance)/(1-2*(x*x+z*z))
    centre = round(422-focal*projected)
    img = rgb(folder / f'shanghai-{row["y"]}-off.png')
    assert img.size == (390, 844)
    # For each pair of adjacent rows, take the greatest absolute 8-bit
    # channel change per pixel, then average across the width of the row.
    rect = 5, centre-13, img.width-5, centre+18
    other = rect[0], rect[1]+1, rect[2], rect[3]+1
    diff = delta(img.crop(rect), img.crop(other))
    strongest = max(sum(diff.crop((0, j, diff.width, j+1)).tobytes())/diff.width for j in range(diff.height))
    return round(strongest, 2)


def load(folder):
    return {r['key']: r for r in json.loads((folder / 'altitude.json').read_text())}


def compare(base, candidate):
    old, new = load(base), load(candidate)
    assert old.keys() == new.keys(), 'Mismatched city selection'
    report = []
    for city, saved in old.items():
        trial = new[city]
        assert saved['opt'] == trial['opt'] and saved['info'] == trial['info']
        previous = {r['y']: r for r in saved['records']}
        assert len(previous) == len(saved['records']), (city, 'repeated reference altitude')
        assert sorted(previous) == sorted(r['y'] for r in trial['records']), (city, 'altitude selection')
        for shot in trial['records']:
            y = shot['y']
            earlier = previous[y]
            for key in ('pose', 'angle', 'camera', 'seen'):
                assert earlier[key] == shot[key], (city, y, key)
            assert not shot['glErr'] and not earlier['glErr']
            frame = {'map': city, 'height': y, 'before': earlier['nums'], 'after': shot['nums']}
            token = f'{city}-{y}'
            if (base / f'{token}-dry.png').exists():
                frame['waterOverDryPixels'] = water_overlap(base, token)
            if city == 'shanghai' and saved['info']['size'] == [390, 844] and saved['opt']['view'] == 'third':
                if all((folder / f'{token}-off.png').exists() for folder in (base, candidate)):
                    frame['peakHorizonRow'] = [skyline(folder, shot) for folder in (base, candidate)]
            report.append(frame)
    assert report
    sums = {name: [sum(r[name][i] for r in report) for i in (0, 1)] for name in ('before', 'after')}
    return {'matched': len(report), **sums, 'rows': report}


if __name__ == '__main__':
    print(json.dumps(compare(Path(sys.argv[1]), Path(sys.argv[2])), indent=2))
