# 無盡之戰｜AR-052 C／model06 石破成年 V4 原稿交接（2026-12-23）

## EW-SHIPO.1｜2026-12-27 正式啟用

[正式提交 08a94d2](https://github.com/littlebow11549/games/commit/08a94d2196959e9999edbbb6116179f944694738) 已於 2026-12-27 [部署成功](https://github.com/littlebow11549/games/actions/runs/52125757844)。公開入口版本 20261227shipo1，15 份線上檔案雜湊與本機相符。另驗 shipo=old 時救援後維持原隊伍且不下載 model06。

熊隊長核准啟用石破。沿用 ea0e556 的本體、旋龜背盾、65 骨和招式。無新建模、無扣點。以下舊紀錄的候選與待實作狀態由本節取代。

- [正式入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261227shipo1&lang=zh-Hant) 不需預覽參數。新流程進 4-1 荒原礦場後在臨時囚禁所救援入隊，保留唯一治療。通關後開放自選編隊，舊存檔依既有通關紀錄處理，重玩時不替換有效的自選陣容。通過 4-2 自動補發海瀾與石破的「潮岩共陣」，已獲得者不重複領取。緊急回退用 shipo=old。
- 4-1 或隊伍帶石破時，在進場前解碼本體、背盾與頭像。救援時立刻同步模型座標，避免對話暫停前人物還在出生原點。沒有更改版面、尺寸、技能數值、存檔格式、四獸或場景。
- [一般入口驗收](../../03_endless_war/assets/records/shipo-release/) 使用本機 Chromium 390 × 844、模擬已通過 3-2 的存檔和現有關卡自動化腳本。腳本加速清敵、觸發救援並逐招測試，未用 shipo=new。非實體手機測量。

目標測試 43 項全數通過。全套 597 項中 574 通過，23 項失敗名稱與前版一致。瀏覽器腳本確認入隊位置、背盾、各招、切換與重開，見[實測輸出](../../03_endless_war/assets/records/shipo-release/game-check.txt)。

## 原稿交付與定位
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


## 2026-12-26 交接更新（Claude 現用分支可直接讀取）
熊隊長指定交接給 Claude。原 `art/endless-war-shipo-v4` (`49b03eecdbec4cc3fcbef55fa1b0d32b7d4b8383`) 之 8 個模型分片、6 張原圖、manifest／README／本交接文件共 17 個檔案已原樣同步到 `claude/fervent-ride-4h0vjm`，提交 `b9acb0d653c1f895cabd9ef32f28db9f0e0ce7c3`。比對原 Git blob 逐項完全相同，重新讀取遠端17檔確認；不必另切分支或上傳，不合併過時設定/程式。原分支保留。

### 最新接手提示詞（貼給 Claude）
請接手 littlebow11549/games `claude/fervent-ride-4h0vjm` 的無盡之戰 AR-052 C／model06 石破成年 V4。先拉最新版，讀 [`docs/handoffs/2026-12-23-endless-war-shipo-v4.md`](2026-12-23-endless-war-shipo-v4.md)、[`03_endless_war/assets/records/shipo-v4/manifest.json`](../../03_endless_war/assets/records/shipo-v4/manifest.json)、AR-052 需求單與共用技能庫 E14／模型綁骨減面流程。提交 b9acb0d 已含原模 8 分片與成年設定圖，直接從當前分支讀取、用本文件 Python 還原兩個 GLB 並驗證各片和完整 SHA256。本體約499.9萬三角面，盾約485.1萬三角面，無骨架／動畫。成人故事過場版已定案，禁止回少年版或重新 Tripo 生成，不另扣點。
先逐步保形減面、烘焙或保留原4K貼圖，再綁人形骨架並測站姿、跑步、基本擊打、受擊及墜倒。依 AR-052 玩家模型 ≤12,000 三角面、2048 貼圖、1.95m，高度及比例相符，+Z朝前、Y=0足底；獨立玄龜盾保留握把與掛點，測盾握持/盾擊/防禦、手臂分離、穿模、腳滑，絕不把盾與人物黏合。招式岩拳、玄甲盾、旋龜震地、龜甲落地、滾甲、旋龜鎮岳按當前觸發時序製作及驗證，特效由程式負責，不烘進原模。先交減面＋骨架＋基礎動畫的可旋轉/試玩代表樣，再依需求逐步確認 4-1 荒原礦場實裝；目前4-1只有立繪對話，不把原五百萬面模型直接上線。不改玩法、不強推、不覆蓋原稿、不自行付費或部署；最新使用者另行授權實裝時才發布。

## 2026-12-26 減面、骨架與動作代表樣完成，等使用者確認

- 原稿 8 個分片與兩個完整 GLB 的 SHA256 全部相符，原稿未改動，未扣點。
- 候選檔在 `littlebow11549/mootech` 分支 `claude/hopeful-cannon-wy3qi5` 的 `game-assets/endless-war/shipo-v4-candidate/`，含製作腳本與量測。這裡先不放，避免未確認的模型跟著部署。
- 本體 9,800 面、獨立盾 2,200 面，合計 12,000。色彩貼圖 2048，1.95 公尺，+Z 朝前，腳底 Y=0。65 節骨架與其他主角同名。
- 14 段動作：待機、跑步、岩拳三段、舉盾、撐盾、盾擊、震地、落地、滾甲、大招、受擊、倒地。盾平時在背上，盾類招式才移到左前臂。
- 量測：跑步踩地腳滑 0，重擊與震地拳頭離地 2 公分內。盾與身體重疊處為手握把手，以及蹲低時腿部最多約 5 公分。
- **接入 4-1 前的缺口**：`guard`、`ground_line`、`taunt`、`fortress` 四種招式只有 `heroes.json` 的數值，遊戲程式尚未實作，要一起補。
- 未做：4-1 接入、特效、實體手機測試。
