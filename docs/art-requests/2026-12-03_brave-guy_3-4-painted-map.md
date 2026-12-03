# AR-013｜勇氣超人 3-4「客服部與匿名留言板」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene12_3-4_callcenter_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-4/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-4「客服部與匿名留言板」——惡言惡語之牆。
- 拼法：房間由南往北串成一條：A → B（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-4_A_stations.png` | A 客服座位區（起點，第 1 波） | 北 | 一排排耳機座位與螢幕排成走道迷宮，有一條死路。 |
| `brave_guy_map_3-4_B_wall.png` | B 留言牆前（狂潮＋魔王） | 南 | 北側巨大匿名留言牆，貼滿重疊的空白便利貼與塗鴉（不可有能讀的字），紅色警示光脈動是焦點；地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a customer service floor with rows of headset stations along the sides, a huge anonymous
message wall at the top centre covered in overlapping blank sticky notes and scribbles (no readable
text), service screens, tiled suites.
Palette 60% mint-grey floor and desks / 30% soft pink sticky notes / 10% red alert lights.
Materials: laminate desks, foam headsets, paper notes, tile.
Lighting: mint-pink fluorescent ambient, a warm red pulse from the message wall as the focal point.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 2 張底圖 ＋ 6 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-4/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-4_A_stations.png` | 1254 × 1254 |
| `brave_guy_map_3-4_A_stations_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-4_A_stations_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-4_A_stations_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-4_B_wall.png` | 1254 × 1254 |
| `brave_guy_map_3-4_B_wall_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-4_B_wall_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-4_B_wall_mask_water.png` | 1254 × 1254 |

- 2 張原生正方形 1254×1254 底圖，直接生成手繪風，未縮放與拼貼，薄荷灰瓷磚、淺粉桌板和色紙、胸口高度的隔板與耳機、螢幕及紅色警示光方向一致。看不到可讀文字、人物或 UI。
- A 北口畫布邊約 x=511–745，B 南口約 x=492–759；B 南口稍寬，整合以中心線約 x=627 與共通淨寬為準。A 南邊已重繪成閉合牆。兩道座位以寬中央走道接北口；右設備角留作死路，最窄縫口不足 12%，建議不要把縫口設為必要通行，不要把裝飾角落當主路。B 北側留言牆面封閉，中央淨空；牆上圖形為不可讀的裝飾筆觸。
- 6 張遮罩皆 1254×1254，純 0／255，三層互斥；water 無水全黑，foliage 取盆栽葉和四角外部葉簇，light 取燈體、亮幕和 B 留言牆警示燈。已核對疊圖；未接 H5，動線及碰撞仍需實機確認，粒子沿用 AR-018 紙張。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
