# AR-014｜勇氣超人 3-5「頂樓老闆辦公室」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene13_3-5_bossroom_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-5/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-5「頂樓老闆辦公室」——冠老闆。
- 拼法：房間由南往北串成一條：A → B（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-5_A_terrace.png` | A 頂樓露台（起點，第 1 波） | 北 | 欄杆、休息沙發、盆景、景觀燈隔出走道；牆外是夜晚城市天際線。 |
| `brave_guy_map_3-5_B_office.png` | B 老闆辦公室（狂潮＋魔王） | 南 | 北側金色棲架與超大辦公桌（金色聚光燈，焦點），一面落地窗夜景；牆上掛著大餅畫框（不要字）；地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a rooftop boss office for an eagle-headed boss. A golden perch and a huge executive desk at the
top centre, a panoramic window wall with a night city skyline, a low terrace railing and lounge seating
along the edges, a framed poster of a big painted pie (empty promises) with no text.
Palette 60% charcoal-plum stone floor / 30% gold and brass / 10% warm red leather.
Materials: polished stone, brushed gold, leather, glass.
Lighting: cool city night through the windows, warm golden spotlight on the perch and desk.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 2 張底圖 ＋ 6 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-5/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-5_A_terrace.png` | 1254 × 1254 |
| `brave_guy_map_3-5_A_terrace_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-5_A_terrace_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-5_A_terrace_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-5_B_office.png` | 1254 × 1254 |
| `brave_guy_map_3-5_B_office_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-5_B_office_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-5_B_office_mask_water.png` | 1254 × 1254 |

- 2 張原生正方形 1254×1254 底圖（逐張直接生成，未縮放、未拼貼），絳紫石地、黃銅垂直欄杆、高樓夜景與暖紅皮革一致；無文字、人物、UI。辦公桌上的鷹形是金屬裝飾紋章，棲架上無禽鳥。
- A 北口約 x=533–721，B 南口約 x=470–784，B 寬約 314 px；共同淨寬約 188 px，中心近 x=627。露台 A 南牆中央是接續到底的低窗臺／矮檻，沒有畫出連到南畫布邊的通道；整合時當作封閉邊界，不要配置南出口。A 露台道具靠兩翼列置，中央為較寬的主要通道，兩側可配置小幅繞行，不是多死巷密集迷宮。B 為低階梯上的桌與空棲架、封閉的夜景窗和左側大餅圖，戰鬥區中央淨空。
- 6 張遮罩與底圖同為 1254×1254，三層純 0／255 且不交疊，據實際圖面勾選盆景葉、花與垂旗、燈體和城市窗點；無水全黑。已目視核對疊圖。未接 H5，A → B 對位與碰撞需整合驗證；飄落物用 AR-018 紙張。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
