# AR-043 無盡之戰：巨獸決戰概念與場地

> ⚠ **暫停中**：等 AR-044 第一批（style02 v3、sheet01 衛焰 v3、style04 漫畫演出樣張）通過使用者驗收再開始，**Tripo 也先不要開始**。之後照 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 的「少年漫畫感、年輕化」一節 製作：少年漫畫動畫風，主角群 15～17 歲。
> - 巨獸決戰的關鍵視覺和姿勢用新畫法，可以加速度線和衝擊格的演出。

- 狀態：使用者授權先製作一套。末世都市首場與共用轉場已出審稿，其他五場待製作。
- 發單部門：中央（階段二，代 ⑤ 場景部；使用者 2026-12-10 指示能發的需求先發）
- 需求對象：GPT
- 付費：無
- 交付資料夾：`03_endless_war/assets/source/pic/concept/`
- 推送分支：見 [README](README.md)
- 依據：使用者 2026-12-10 新增的玩法（[PLAN 第三節](../../03_endless_war/PLAN.md)）；區域設定 concept01～13 V2；巨獸設定圖 V2

> **2026-12-10 修訂（依遊戲總監審核與使用者定案的視覺決定）**：見 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 與修訂單 [AR-044](2026-12-10_endless-war_art-revisions.md)。
> - 巨靈畢方照 AR-044 的 sheet19 和尺度表 sheet21：建議先等 sheet19 交付；朱厭以外的場地可以先畫。
> - 末世都市照 AR-044 的 concept01 重做版。
> - 可破壞建築改成每種至少 3 個破壞階段：完好、半毀、倒塌。
> - **追加交付**（每場各一張，2560×1440）：巨獸的決戰姿勢（近身扭打或互抓、擊退受創、大招互拼）。夔那一場要表現劇情情感：他還認得衛焰。
> - **追加交付**：轉場分鏡一張（直式 1080×1920，6 格）：副本結束 → 巨獸恢復原尺度 → 衛焰變身 → 進入大地圖。

## 目的
使用者 2026-12-10 新增巨獸決戰並定案：
- **每區都有**：每區的首領戰之後接一場，隱藏章也有一場，共 6 場。
- **衛焰變身巨靈畢方**：保有意識。
- **一對一巨獸格鬥**：在一整座城市或區域大小的地圖上和巨獸對打，可以撞毀建築。

本單先定每場的畫面與場地方向。正式的場地母圖要等場景部寫好場地規劃才另開單。

## 共同規格
每場交 2 張，2560×1440 PNG：
1. **對峙主視覺**：巨靈畢方與該區巨獸在城市尺度下對峙。巨獸比高樓還大，人和車極小。延續專輯封面的尺度感，要有一個明確的光源。
2. **場地概念與素材表**：從上方約 52 度斜看整個場地，畫出可破壞的建築（3～4 種，每種畫完好和半毀兩個狀態）、地標、危險地形和地面材質，最後加色票。之後會拆給 Tripo 建模，物件要完整、彼此不重疊。

## 逐場清單

| 檔名 | 區域與巨獸 | 場地方向 |
|---|---|---|
| `endless_war_kaiju01_city.png`、`kaiju01_city-kit.png` | 末世都市：朱厭 | 反應爐街區周圍的高樓群與高架道；遠方有發光的反應爐塔 |
| `endless_war_kaiju02_deepsea.png`、`kaiju02_deepsea-kit.png` | 沉沒港區：相柳 | 半淹的港口與碼頭吊車，水面及膝；九頭從海中升起 |
| `endless_war_kaiju03_storm.png`、`kaiju03_storm-kit.png` | 雷暴浮城：夔 | 浮島之間以鎖鏈和箱梁軌道相連，雷暴列車與雷神塔；有墜落邊緣 |
| `endless_war_kaiju04_earth.png`、`kaiju04_earth-kit.png` | 荒原礦場：狍鴞 | 露天礦坑、巨型採掘機、熔岩裂谷；獸核輸送管可以破壞 |
| `endless_war_kaiju05_kunlun.png`、`kaiju05_kunlun-kit.png` | 崑崙：燭龍 | 崑崙山腹與天地之間，晝夜隨燭龍睜眼、閉眼切換（主視覺畫白晝，素材表附夜間色） |
| `endless_war_kaiju06_mirror.png`、`kaiju06_mirror-kit.png` | 鏡淵：藏鏡者（帝江） | 前五區碎片倒映、時間倒流的鏡面空間；衛焰此時是神焰・畢方 |

## 禁止
- 文字、浮水印。
- 照抄專輯封面或其他作品。
- 畫成副本房間的配置。這裡是巨獸尺度的開放場地。
- 覆蓋既有檔案；重做用 `_v2`。

## 檢查方式（Claude 收檔後執行）
- 尺寸、素材表物件完整而且不重疊。
- 巨靈畢方與巨獸的造型要和設定圖一致。
- 遊戲總監審核，再請使用者驗收。

## 交付紀錄
### 末世都市・朱厭

依都市 concept01 v3、朱厭 sheet11 v2、巨靈畢方無字造型參考及漫畫畫法繪製。交付本場三張無字原圖與六格直式轉場。採各檔原生解析度。本場為概念設計，場地正式母圖與 3D 模型仍待場景規劃和製作。

- [對峙主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_kaiju01_city.png) 以單足巨鶴、白首朱厭與遠方反應爐塔建立三層尺度。
- [決戰場地與建築破壞階段](../../03_endless_war/assets/source/pic/concept/endless_war_kaiju01_city-kit.png) 含環形高架、斷層與三類建築各三個狀態。
- [交鋒姿勢](../../03_endless_war/assets/source/pic/concept/endless_war_kaiju01_city-poses.png) 依序為擒拿、擊退、招式對撞。
- [六格轉場](../../03_endless_war/assets/source/pic/cinematics/endless_war_kaiju01_city-transition.png) 從房內首領、朱厭回復原尺度，演到衛焰與畢方同步、進入城市決戰。

[本輪檔案規格與雜湊](../../03_endless_war/assets/records/endless_war_urban_sortie_delivery.csv) · [審稿短冊](../../03_endless_war/artbook/downloads/urban-sortie-review.pdf)
