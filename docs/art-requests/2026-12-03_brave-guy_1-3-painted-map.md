# AR-005｜勇氣超人 1-3「教官室與司令台」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene04_1-3_discipline_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_1-3/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 1-3「教官室與司令台」——不敢說「你是錯的」。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 1-1 花瓣圖集（不用畫）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_1-3_A_office.png` | A 教官室外走廊（起點，第 1 波） | 北 | 教官室門廊與窗戶在牆上（窗內暖光）；一排排整齊的盆栽排成 S 形通道。 |
| `brave_guy_map_1-3_B_square.png` | B 集合廣場（第 2 波） | 南、北 | 地上有排隊標線；矮花台與石凳把廣場隔成迷宮，有一條死路，盡頭放發光的哨子。 |
| `brave_guy_map_1-3_C_podium.png` | C 司令台前（狂潮＋魔王） | 南 | 北側是石砌司令台、旗桿與垂下的紅旗（焦點，聚光燈）；地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a school assembly square in front of the discipline office. A raised stone podium (stage) with a
flagpole and limp red flag at the top centre, blue-grey stone steps, a heavy desk with a whistle and a
stack of blank demerit slips beside the office porch, rows of potted plants standing at attention.
Palette 60% slate-grey flagstone / 30% dark varnished wood / 10% red flag and stamp ink.
Materials: cut stone, lacquered wood, cloth, brass whistle.
Lighting: overcast cool light, harsh spotlight on the podium; warm lamp inside the office window.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_1-3/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_1-3_A_office.png` | 1254 × 1254 |
| `brave_guy_map_1-3_A_office_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-3_A_office_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-3_A_office_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_1-3_B_square.png` | 1254 × 1254 |
| `brave_guy_map_1-3_B_square_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-3_B_square_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-3_B_square_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_1-3_C_podium.png` | 1254 × 1254 |
| `brave_guy_map_1-3_C_podium_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-3_C_podium_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-3_C_podium_mask_water.png` | 1254 × 1254 |

- 3 張原生 1254×1254 方形手繪生成底圖 + 9 張同尺寸遮罩，未縮放或拼貼。逐張審圖：A 教官室暖窗、靠牆書桌與雙向錯位盆栽；B 排隊線、兩道低花台/石凳形成折線、右壁 U 形死巷有發亮哨子；C 北側司令台、聚光、垂紅旗，中央與南側戰區無實體障礙。無文字、數字、UI、人物。B 已修掉主路的窄縫，修正版兩花台間可見淨寬約 195 px（16%），用碰撞實測再定。
- 門口以原生 1254 畫布的約略通行帶標示：A 北 x≈510–912（比原規格 20% 明顯寬，中心偏右約 84 px）；B 南/北 x≈494–759；C 南 x≈497–757。北向拼接 A→B→C，三片共同通行帶約 x≈510–757；請依通行帶做對位，並以碰撞/邊界避免 A 北口旁緣出現假可走區。A 兩排盆栽間的個體空隙約 45–50 px，若要保留 S 形意圖，不宜當分隔帶可通行捷徑。
- 三層遮罩逐張疊回源圖檢查：花草與旗布走 foliage，不含主要花盆、牆與路面；燈、亮窗及哨子走 light；無水，water 全黑。純黑白互斥。沿用既有 1-1 花瓣圖集。
- 僅美術資產自檢，未接 H5；請用場內動線和碰撞驗收 B 的折線與哨子死巷及 C 的淨空。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
