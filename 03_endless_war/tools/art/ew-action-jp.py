"""Build the action-label subset from NotoSansCJKjp-Black.otf (SIL OFL 1.1)."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import json
import sys

root = Path(__file__).resolve().parents[2]
source = TTFont(sys.argv[1])
labels = json.loads((root / "i18n/ja.json").read_text())
options = subset.Options()
options.layout_features = []
options.name_IDs = [0, 1, 2, 4, 5, 6, 13, 14]
font = subset.Subsetter(options)
font.populate(text="".join(labels.values()) + "ゲーム開始", unicodes=range(32, 127))
font.subset(source)
for record in source["name"].names:
    name = {1:"EW Sprint JP", 2:"Black", 4:"EW Sprint JP Black", 6:"EWSprintJP-Black"}.get(record.nameID)
    if name:
        record.string = name.encode(record.getEncoding())
cff = source["CFF "].cff
cff.fontNames[0] = "EWSprintJP-Black"
cff.topDictIndex[0].FamilyName = "EW Sprint JP"
cff.topDictIndex[0].FullName = "EW Sprint JP Black"
source.flavor = "woff"
source.save(root / "assets/runtime/fonts/ew-sprint-jp.woff")
