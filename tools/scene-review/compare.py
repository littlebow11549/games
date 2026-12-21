"""Compare matching captures as a self-contained HTML proof without resampling source files."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

TITLES = {"01":"記憶水晶", "02":"勇氣超人", "03":"無盡之戰", "04":"星之旅途", "custom":"自訂遊戲"}
LABELS = {"flash":"亮起提示","turn":"玩家回合","clash":"巨獸對決","play":"實際畫面",
          "final":"原材質","clay":"灰模","wire":"線框","march":"行軍","advance":"前進四公尺","battle":"首領戰"}

def load(folder):
    return json.loads((folder/"report.json").read_text())

def comparison(folder, base=None):
    report=load(folder)
    prior=load(base) if base else {"games":{}}
    cards=[]
    for key,game in report["games"].items():
        if key not in TITLES or not game["ok"]:
            raise ValueError("Unverified scene: "+key)
        old=prior["games"].get(key)
        if base and not old:
            raise ValueError("No matching baseline: "+key)
        if old and (not old["ok"] or old["viewport"]!=game["viewport"] or old["path"]!=game["path"]):
            raise ValueError("Incompatible route or viewport")
        if old and (old.get("seed")!=game.get("seed") or old["shots"].keys()!=game["shots"].keys()):
            raise ValueError("Incompatible seed or frame list")
        shots=[]
        for name,frame in game["shots"].items():
            if name not in LABELS:
                raise ValueError("Unknown frame")
            pair=[(folder,frame,"排距試驗" if game.get("study") else "本次")]
            if old:
                before=old["shots"][name]
                if before["size"]!=frame["size"] or (key in ("04","custom","01") and before["state"]!=frame["state"]):
                    raise ValueError("Incompatible frame")
                pair.insert(0,(base,before,"基準"))
            images=[]
            for root,shot,tag in pair:
                raw=(root/key/(name+".png")).read_bytes()
                if hashlib.sha256(raw).hexdigest()!=shot["sha256"]:
                    raise ValueError("Evidence changed")
                src=base64.b64encode(raw).decode()
                caption=f'{tag} · {shot["size"][0]} × {shot["size"][1]} · 平均亮度 {shot["luma"]:.1f}'
                images.append(f'<figure><img alt="{tag}" src="data:image/png;base64,{src}"><figcaption>{caption}</figcaption></figure>')
            shots.append(f'<h3>{LABELS[name]}</h3><div>{"".join(images)}</div>')
        notes={"01":"固定提示順序。對照發光提示與玩家可輸入的棋盤。外部字型已隔離。",
               "02":"1-0 關卡。先看操作介面，再看同一幀的三種材質。灰模與線框只呈現不透明網格。",
               "03":"第一場巨獸戰。對照橫向畫面、可點擊目標與血條。動態依遊戲狀態取樣。",
               "04":"遠征畫布。以相同隊伍、位置與時間檢查角色遮擋和首領預警。",
               "custom":"依遊戲指定的就緒條件取景。"}
        note=notes[key]
        if game.get("study"):
            note+=" 排距試驗只在本機生效。請留意前排腳下與後排頭部的距離。"
        cards.append(f'<section><h2>{TITLES[key]}</h2><p>{note}</p>{"".join(shots)}</section>')
    return """<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>遊戲場景實測</title>
<style>body{margin:4vw auto;padding:0 4vw;max-width:1060px;color:#eeeaf9;background:#151423;font:16px/1.6 system-ui}h1,h2,h3{margin:.6em 0}h2{color:#ffd88b}h3{font-size:1rem}p,figcaption{font-size:.88rem;color:#c5c4da}section{border-top:1px solid #484559;margin-top:2rem}div{display:flex;gap:1em;flex-wrap:wrap}figure{margin:0;min-width:0;max-width:100%;flex:1 1 310px}img{max-width:100%;height:auto;display:block}figcaption{margin:.45em 0 1.2em}img{cursor:zoom-in}figure:has(.zoom){flex-basis:100%;overflow:auto}img.zoom{max-width:none;cursor:zoom-out}</style>
<h1>遊戲場景實測</h1><p>Chromium 模擬 · 點擊圖片可切換原始尺寸 · 平均亮度 0–255</p>"""+"".join(cards)+"""<script>for(const im of document.images)im.onclick=()=>im.classList.toggle("zoom")</script></html>"""

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("current",type=Path)
    parser.add_argument("--base",type=Path)
    parser.add_argument("--out",required=True,type=Path)
    args=parser.parse_args()
    html=comparison(args.current,args.base)
    with args.out.open("x",encoding="utf-8") as f:
        f.write(html)
