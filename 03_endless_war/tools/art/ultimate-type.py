"""Build EW Strike title subset. Supply NotoSerifCJKtc-Black.otf (OFL 1.1)."""
import json
import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[2]
letters = set()
for lang in ['zh-Hant', 'ja', 'en']:
    d = json.loads((root / f'i18n/{lang}.json').read_text())
    for k, v in d.items():
        if k.startswith(('combat.ult.', 'duel.move.')) or k == 'quick.divineName':
            letters.update(v + v.upper())

# The broad, simple glyphs carry the long attack strokes, in 1000 UPM.
forms = {
    '天': '''M94 766 L700 774 L868 853 L827 786 L967 809 L864 674 L558 661
             L539 473 L787 486 L971 549 L906 433 L985 467 L905 373 L595 360
             Q740 140 1050 39 L905 -3 L956 -78 Q610 -11 468 281
             Q331 13 -93 -107 L32 -2 L-7 3 Q271 126 346 348
             L-36 333 L68 452 L375 470 L394 660 L14 646 Z''',
    '九': '''M22 620 L340 625 L344 802 L564 877 L503 815 L494 634
             L663 639 L847 720 L793 606 L762 147 L889 159 L1034 361
             L956 56 L1014 26 L899 -21 L697 -26 Q572 -24 587 116 L629 512
             L478 505 Q426 64 -70 -108 L43 1 L-13 -1 Q251 178 309 496 L-48 478 Z''',
    '文': '''M291 836 L525 854 L607 708 L457 666 L735 683 L958 774
             L902 674 L1016 698 L898 567 L752 560 Q688 334 570 217
             Q754 114 1053 46 L875 -6 L928 -80 Q639 -26 460 112
             Q277 -22 -84 -103 L48 -18 L-23 -23 Q263 97 356 206
             Q221 340 152 546 L-22 530 L81 653 L419 667 Z
             M307 544 Q361 418 461 317 Q536 398 586 553 Z''',
    '女': '''M330 876 L537 829 L474 771 L399 576 L775 587 L1004 668 L897 534
             L986 546 L740 474 Q684 281 606 199 L984 44 L788 -81 L486 92
             Q302 -39 -88 -102 L61 -22 L-17 -17 Q268 67 341 148 L61 250
             L190 451 L-30 438 L59 564 L241 571 Z
             M335 458 L251 306 L452 246 L566 474 Z''',
    '方': '''M320 833 L533 859 L606 705 L469 668 L761 683 L993 780 L927 660
             L1016 692 L902 565 L444 548 L423 420 L669 433 L863 509
             L766 32 L538 -99 L410 74 L589 53 L644 315 L394 304
             Q290 10 -76 -99 L19 -13 L-26 3 Q243 156 270 543 L-26 528 L57 654 L440 670 Z''',
    '岳': '''M125 755 L684 815 L818 889 L958 748 L284 667 L283 583
             L801 600 L980 667 L891 500 L735 498 L726 361 L832 365 L1028 447
             L911 255 L-24 229 L51 346 L112 347 Z
             M278 478 L270 350 L561 359 L572 490 Z
             M66 155 L241 218 L229 54 L415 58 L425 225 L615 236 L587 62
             L762 70 L779 178 L958 243 L901 -69 L731 -94 L742 -44 L-6 -72 Z''',
}

font = TTFont(sys.argv[1])
subset_builder = subset.Subsetter()
subset_builder.populate(text=''.join(sorted(letters)))
subset_builder.subset(font)
cmap = font.getBestCmap()
assert not letters - set(map(chr, cmap))
glyphs = font.getGlyphSet()
top = font['CFF '].cff.topDictIndex[0]
# Preserve counters on dense traditional characters. Widen horizontal strokes
# and cut the outside terminals into forward points, with restrained overshoot.
for char in sorted(letters):
    if ord(char) < 0x3000:
        continue
    name = cmap[ord(char)]
    original = RecordingPen()
    glyphs[name].draw(original)
    target = T2CharStringPen(font['hmtx'][name][0], glyphs)
    if char in forms:
        parse_path(forms[char], target)
    else:
        weight = 11 if char in '鰩嘯蹟龜鎮霆' else 18
        ops = original.value
        for i, (action, pts) in enumerate(ops):
            if action in ('lineTo', 'moveTo'):
                x, y = pts[0]
                if i + 1 < len(ops) and ops[i+1][0] == 'lineTo':
                    a, b = ops[i+1][1][0]
                    if abs(a-x) > 100 and b == y:
                        y += weight if a < x else -weight
                        if x < 145 and a > x:
                            x -= 58
                        if x > 780 and a < x:
                            x += 54
                if action == 'lineTo' and ops[i-1][1]:
                    a, b = ops[i-1][1][-1]
                    if abs(x-a) > 100 and b == pts[0][1]:
                        y += weight if x < a else -weight
                pts = [(x, y)]
            getattr(target, action)(*pts)
    old = top.CharStrings[name]
    top.CharStrings[name] = target.getCharString(old.private, old.globalSubrs)

for entry in font['name'].names:
    names = {1:'EW Strike', 2:'Regular', 3:'EW Strike 1.0', 4:'EW Strike', 6:'EWStrike',
             16:'EW Strike', 17:'Regular'}
    if entry.nameID in names:
        entry.string = names[entry.nameID].encode(entry.getEncoding())
top.FamilyName = top.FullName = 'EW Strike'
font['CFF '].cff.fontNames = ['EWStrike']
font.save(root / 'assets/runtime/fonts/ew-strike.otf')
