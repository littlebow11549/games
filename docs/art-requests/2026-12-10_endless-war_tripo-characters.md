# AR-036 無盡之戰：Tripo 角色模型、綁骨與動作

> ✅ **恢復製作（2026-12-10）**：使用者已認可 AR-044 第二輪總覽圖（清單見 VISUAL_DIRECTION.md 已定案）。照少年漫畫畫法製作。尚未定案的部分：衛焰 sheet01 v3、石破、ui03、style04 字型；用到這些的項目等它們定案。
> - 角色建模用 AR-044 的 v3 無字原畫，不用 v2。
> - 遊戲裡會用卡通著色加描邊，貼圖請用平塗加硬陰影，不要厚塗的光影。

- 狀態：待製作
- 發單部門：中央（階段二，代 ⑥ 角色動作部；使用者 2026-12-10 指示能發的需求先發，讓 GPT 同步進行）
- 需求對象：GPT（含 Tripo）
- 付費：Tripo 點數。開工前先估算總點數寫進交付紀錄；點數不足就停下來回報，經中央請使用者同意，不改用佔位或平面圖
- 交付資料夾：原始輸出 `03_endless_war/assets/source/model/characters/`；遊戲用 GLB `03_endless_war/assets/runtime/models/characters/`；生成紀錄 `03_endless_war/assets/records/endless_war_tripo-log.csv`
- 推送分支：見 [README](README.md)
- 依據：人物設定圖 V2（AR-031、群像 cast）。設定圖之後若被退回重做，對應模型以 `_v2` 跟著重做

> **2026-12-10 修訂（依遊戲總監審核與使用者定案的視覺決定）**：見 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 與修訂單 [AR-044](2026-12-10_endless-war_art-revisions.md)。
> - 衛焰、沈霆、白芷可以立即開始。衛焰的服裝青銅點綴是小面積，AR-044 交付前先用 v2。沈霆的雷光依新的藍白色。
> - 巨靈畢方（model08）和神焰・畢方（model07）等 AR-044 的 sheet19、sheet20 交付後才開始，不用 sheet07 的人身版。
> - 白崇等 AR-044 的修訂版。
> - 司鏡：使用者已認可 sheet10_sijing_v2，可以立即開始。建模用無字原畫。

## 目的
做出遊戲裡可以直接操作的 3D 角色：俯視 52° 鏡頭、手機直式畫面上角色約 90 px 高。

## 製作順序（第一區的垂直切片要先用到的排前面）
1. 衛焰、沈霆、白芷（起始三人；使用者已對衛焰第二版給正面回饋）
2. 巨靈畢方（巨獸決戰用，見下方說明）
3. 月璃、海瀾、石破
4. 衛焰「神焰・畢方」形態
5. 劇情 NPC：白崇、嚴烈（人形）、院長司鏡

## 逐項清單

| 檔名（runtime） | 依據 | 身高 | 面數上限 | 貼圖 |
|---|---|---|---|---|
| `endless_war_model01_weiyan.glb` | sheet01_weiyan_v2 | 1.72 m | 12,000 | 2048 |
| `endless_war_model02_shenting.glb` | sheet02_shenting_v2 | 1.80 m | 12,000 | 2048 |
| `endless_war_model03_baizhi.glb` | sheet03_baizhi_v2 | 1.62 m | 12,000 | 2048 |
| `endless_war_model04_yueli.glb` | sheet04_yueli_v2 | 1.60 m | 12,000 | 2048 |
| `endless_war_model05_hailan.glb` | sheet05_hailan_v2 | 1.66 m | 12,000 | 2048 |
| `endless_war_model06_shipo.glb` | sheet06_shipo_v2 | 1.95 m | 12,000 | 2048 |
| `endless_war_model07_weiyan-final.glb` | sheet07_weiyan-final_v2（神焰・畢方） | 1.72 m（火翼另計） | 12,000 | 2048 |
| `endless_war_model08_giant-bifang.glb` | sheet07 的畢方覺醒靈相、storyboard01 | 遊戲內放大到約 60 m，模型照 1 單位 = 1 m 交付約 6 m | 20,000 | 2048 |
| `endless_war_model09_baichong.glb` | sheet08_baichong_v2 | 1.78 m | 8,000 | 1024 |
| `endless_war_model10_yanlie.glb` | sheet09_yanlie_v2 | 1.85 m | 8,000 | 1024 |
| `endless_war_model11_sijing.glb` | sheet10_sijing_v2 | 1.82 m | 8,000 | 1024 |

身高以設定圖為準；設定圖沒有標示的，用上表的數字。

**巨靈畢方**：巨獸決戰（使用者 2026-12-10 定案：每區首領戰後接一場，一對一巨獸格鬥）裡衛焰的變身。單足巨鶴形的火鳥，保有衛焰的意識。輪廓要在遠鏡頭下一眼認得：單足、火翼、長喙、胸口衛焰的火核。

## 共同規格
- 流程：
  1. 從設定圖的正面全身裁圖，以 image-to-3D 生成。
  2. 檢查 rendered image：要是一整個 mesh、A-pose、四肢分開、道具不黏在身上，Tripo 的 quad 和 generate parts 都不要開。
  3. 免費的 rig-check。
  4. 綁骨：人形用 `v3.0-20260909`，spec 用 `tripo`；巨靈畢方用檢測出的 rig type。
  5. validate-rig。
  6. 套動作預設：idle、run、dive（閃避）、slash（近戰）、shoot（施放）、hurt、fall（倒下）。
  7. smart low poly 減面到面數上限。
  8. 輸出 GLB。
- 套動作時不要用 animate in place。根骨位移保留，Claude 接入時會去掉水平位移。
- 座標：Y 軸朝上、1 單位 = 1 公尺、原點在兩腳中間的地面、面向 +Z。
- 武器：衛焰的耳罩、側背包，沈霆的雷槍等裝備，要能從設定圖辨認。單手武器若綁骨失敗，就分成獨立 GLB，掛在手骨上，檔名加 `_prop`。
- 靈相（山海異獸精靈）不做成模型，由特效需求單 AR-041 處理。
- 失控半獸化不另做模型：多交一張失控用的 albedo 和 emissive 貼圖，檔名加 `_overload`，由 Claude 用材質切換。
- 每做一步，就在 `endless_war_tripo-log.csv` 記一行，欄位：日期、檔名、步驟、task id、模型版本、prompt 或輸入圖、設定、點數、輸出檔、結果。

## 禁止
- 不得以多個零件拼湊冒充一體角色，也不得交未綁骨的靜態模型。
- 不得覆蓋既有檔案；重做用 `_v2`。
- 不得超過面數與貼圖上限。

## 檢查方式（Claude 收檔後執行）
- `node 02_brave_guy/tools/qa/validate-glb.mjs <檔> --max-tris 12000 --max-texture 2048 --rigged`，NPC 和巨靈畢方依上表調整上限。
- 在遊戲鏡頭下截圖：直式 390×844、橫式 844×390，看輪廓與主色辨識度。
- 逐支播放動作，看變形、腳滑、穿模。
- 遊戲總監審核外觀是否符合設定圖，再請使用者驗收。

## 交付紀錄
（GPT 填寫：日期、檔名、面數、貼圖、動作清單、點數、與需求不同或做不到的地方）

### 2026-12-11｜起始三人 Tripo 原始輸入

- 從已定案的 v3 無字設定圖擷取正面全身：衛焰 388×904、沈霆 423×849、白芷 355×842。保留原像素，無補繪、無放大、無強行改正面姿勢；耳罩、肩包、四肢輪廓均已目視。沈霆的雷槍未混入人物裁圖。
- 檔案：`03_endless_war/assets/source/model/characters/endless_war_model01_weiyan_input_front_v1.png`（02、03 同規則）。[原圖、裁切座標與 SHA-256](../../03_endless_war/assets/records/endless_war_ar036_starting-team_inputs_sha256.csv)。
- 尚未送 Tripo、未扣點、未交 GLB／骨架／動作。本階段只交原始輸入；生成後必須檢查 A-pose、貼圖、可分離道具、骨架及七段動作。API 公開估算：V3.1 標準貼圖 30＋綁骨 25＋七動作 70＋事後減面 30，共 155 點／位；三位 465 點，不含重跑或額外匯出。此為 API 基準，非網頁結帳費率或帳號餘額。

## Tripo 輸入圖 總監審核（2026-12-11）與修改單
model03 白芷輸入圖通過。
1. 全部輸入圖解析度提高，長邊至少 1536px（現在約 355～423×842～904）。
2. model01 衛焰：背景改單一中性色，去掉淡藍色塊。
3. model02 沈霆：長外套下擺收窄貼近雙腿，避免建模薄片錯誤。
