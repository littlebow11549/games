"""Build the review UI display subset from the licensed Noto Serif CJK TC Black."""
import json
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[2]
text = '0123456789+・／：　神焰爆發司鏡鏡身帝江真身逆熵傷勢回溯青銅之鐘鏡淵回聲廊夔相柳狍鴞朱厭燭龍'
for lang in ['zh-Hant', 'ja', 'en']:
    text += ''.join(json.loads((root / f'i18n/{lang}.json').read_text()).values())
font = TTFont(sys.argv[1])
sub = subset.Subsetter()
sub.populate(text=text+text.upper())
sub.subset(font)
for record in font['name'].names:
    names = {1:'EW Display',2:'Regular',3:'EW Display 1',4:'EW Display',6:'EWDisplay',16:'EW Display',17:'Regular'}
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
cff = font['CFF '].cff
cff.topDictIndex[0].FamilyName = cff.topDictIndex[0].FullName = 'EW Display'
cff.fontNames = ['EWDisplay']
font.save(root/'assets/runtime/fonts/ew-display.otf')
