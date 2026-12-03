# AR-004｜勇氣超人 1-2「籃球場」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene03_1-2_court_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_1-2/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 1-2「籃球場」——說不出「不要」。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 1-1 花瓣圖集（不用畫）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_1-2_A_entry.png` | A 看台入口（起點，第 1 波） | 北 | 木製看台靠左右牆，球袋、置物籃、長椅排成兩排，隔出三條走道。 |
| `brave_guy_map_1-2_B_practice.png` | B 練習場（第 2 波） | 南、北 | 兩組可移動籃球架、球車、跳箱、角錐把場地分成迷宮，有一條死路，盡頭放一顆發光的籃球當獎勵點。 |
| `brave_guy_map_1-2_C_main.png` | C 主球場（狂潮＋魔王） | 南 | 完整球場線，地板中央淨空給魔王戰；北側是空白計分板，四角探照燈打出暖色光池；鐵絲網和藤蔓圍邊。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: an outdoor school basketball court at night. Two hoops on the side edges, court lines painted on
the floor, wooden bleachers along one side, chain-link fence with climbing vines, a scoreboard frame with
a blank face, scattered sports bags and a few coins on the ground near the bleachers.
Palette 60% teal-green court surface / 30% warm honey wood bleachers / 10% orange basketball and floodlight glow.
Materials: rubber court, varnished wood, chain-link metal, canvas.
Lighting: cool night ambient, two warm floodlights casting pools of light on the court corners.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_1-2/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_1-2_A_entry.png` | 1254 × 1254 |
| `brave_guy_map_1-2_A_entry_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-2_A_entry_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-2_A_entry_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_1-2_B_practice.png` | 1254 × 1254 |
| `brave_guy_map_1-2_B_practice_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-2_B_practice_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-2_B_practice_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_1-2_C_main.png` | 1254 × 1254 |
| `brave_guy_map_1-2_C_main_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-2_C_main_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-2_C_main_mask_water.png` | 1254 × 1254 |

- 用籃球場概念圖取夜色、材質與配色，沿用 1-1 高角度俯視畫法。三張底圖各自直接生成，未縮放、未拼貼，地面不含任何文字、數字、UI 或人物。
- A 看台靠牆，兩排器材與長椅分出三條路；B 在兩座可移動籃框之間留出可繞行的器材路線，右下有發光籃球凹位；C 只有球場線，中央無障礙，雙側籃框、四角暖色探照燈及北側空白計分板。
- 3 張遮罩／房，與底圖同尺寸，只有 0／255 且不重疊。目視疊圖：樹冠、花叢和藤蔓對 foliage；燈及 B 右下獎勵球對 light；無水，water 全黑。飄落花瓣沿用 1-1。
- 門口在原生畫布邊約為 A 北 x=504–749、B 北 x=523–727、B 南 x=526–725、C 南 x=502–754。以各口共同淨寬置中對接；B 右下凹位的碰撞入口須現場驗證，C 布置不得侵入主球場中央。此批只交美術，未接 H5 或測實機。
