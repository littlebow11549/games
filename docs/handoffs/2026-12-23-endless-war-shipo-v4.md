# 無盡之戰｜AR-052 C／model06 石破成年 V4 原稿交接（2026-12-23）

## 交付與定位
- 使用者指定依故事過場成年版，而非 AR-044／V3 少年臉。原畫與三視圖不覆蓋既有檔。原有遊戲、故事過場及 V3 保留。I10 設定集（210 頁）第 16 頁更換石破成人版，原版面、精靈及裝備說明保留；PDF 本身已私有交付使用者，本分支歸檔可編輯設定圖、模型及三視圖原稿。
- 素材部門：④ 美術需求與收檔／model06 角色建模。分支 art/endless-war-shipo-v4；不合併正式版，不修改任何執行期檔案。
- 來源：故事過場 `endless_war_cg13_shell.png`、`endless_war_cg13_shipo-defects.png`、`endless_war_ed06_gift.png`；E14 T 字站姿。採用三視圖正面、鼻朝左的 90 度側面、背面；岩盾分開生成，避免與手及軀幹黏合。
- 設定圖：`03_endless_war/assets/source/pic/sheet/endless_war_sheet06_shipo_v4_adult.png` 為原生 1536×1024；`endless_war_sheet06_shipo_v4_adult_print.png` 為 I10 印刷版 2400×1600 合成，不宣稱增加原生細節。
- 本體：成人肌肉比例、黑黃礦工衣甲、肩臂紋路、粗臂護腕、右側金色繩索；岩盾玄武石板、黃金裂紋及青色縫隙、背面機械握把。兩份原始 GLB 分開保存。4K 原始內嵌貼圖各三張，無骨架、無動作。
- Tripo H3.5 私有生成本體與盾各 70 點，總計 140 點；匯出時餘額 90 點。正、側、背面已在 Tripo 旋轉目視检查；GLB 2.0 header、長度、JSON、BIN、面數與內嵌貼圖核對；SHA-256 及分片回組檢查相符。沒有遊戲、動畫、手機實機測試。
- 本體 4,999,356 三角面、190,101,340 bytes；盾 4,851,170 三角面、184,398,060 bytes。原模不能直接進 H5。後續由 3D 承辦做降面、貼圖保留、骨架與動作，獨立盾掛點，確認角色高度 1.95 m；驗收腳底、手臂分離、抓握、穿模、跑步、攻擊／防禦，才可產出 runtime/model06.glb。未另扣點、未上線。
- 完整檔案表、每片和重組後的 SHA-256：[`manifest.json`](../../03_endless_war/assets/records/shipo-v4/manifest.json)。

## 無損還原 GLB
原始兩大檔因 Git 單檔上限，以 48 MiB 位元組分片保存於 `03_endless_war/assets/source/model/characters/`。檔案未重新編碼、未簡化或壓縮。從 repo 根目錄執行（輸出到目前目錄之外的工作區也可依需要更改 out）：
```python
import json, hashlib
from pathlib import Path
m = json.loads(Path("03_endless_war/assets/records/shipo-v4/manifest.json").read_text())
for model in m["models"]:
    out = Path(model["original_filename"])
    if out.exists():
        raise FileExistsError(out)
    h = hashlib.sha256()
    with out.open("xb") as f:
        for part in model["parts"]:
            data = Path(part["path"]).read_bytes()
            assert len(data) == part["bytes"] and hashlib.sha256(data).hexdigest() == part["sha256"]
            f.write(data)
            h.update(data)
    assert out.stat().st_size == model["bytes"] and h.hexdigest() == model["sha256"]
    print(out, "verified")
```

## 貼到新對話的交接提示詞
請接手 GitHub littlebow11549/games 分支 art/endless-war-shipo-v4 的《無盡之戰》AR-052 C／model06 石破成年 V4。先讀 docs/handoffs/2026-12-23-endless-war-shipo-v4.md 和原稿 manifest，依指示完整還原本體與岩盾 GLB 並核對雜湊。成年過場造型是這次新基準，勿回到少年 V3，不需再生成。先確認成人模型外形、無損降面及四千貼圖，骨架與動作需先驗收再進遊戲。盾保持獨立掛點；不得直接以近五百萬面的原模上線，未經授權不扣點、不改戰鬥、不部署。
