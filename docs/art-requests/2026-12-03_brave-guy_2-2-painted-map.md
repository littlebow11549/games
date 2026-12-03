# AR-008｜勇氣超人 2-2「夜晚的村落」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene07_2-2_village_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_2-2/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 2-2「夜晚的村落」——地獄超人。
- 拼法：房間由南往北串成一條：A → B（A 最南）。每間的北門接下一間的南門。
- 飄落物：需要新圖集：火星與灰燼（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_2-2_A_gate.png` | A 村口（起點，第 1 波） | 北 | 木柵欄、水井、掛著的紙燈籠和木桶隔出路；兩側木屋窗戶都亮著。水井要有水面（給水流遮罩）。 |
| `brave_guy_map_2-2_B_plaza.png` | B 村落廣場（狂潮＋魔王） | 南 | 北側是神社式的門與暗梅色（不要螢光紫）火盆，是唯一焦點；廣場中央淨空，四周木屋與燈籠。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a wooden village at night, a boss arena. Timber houses around the edges with every window lit,
a stone well, hanging paper lanterns, a low stone perimeter wall, a shrine-like gate at the top centre
with dark plum-coloured flames (not neon) flickering in braziers.
Palette 60% blue-grey weathered wood / 30% warm lantern amber / 10% dark plum fire.
Materials: weathered timber, paper lanterns, rough stone, iron braziers.
Lighting: cool night ambient, warm amber pools under every lantern, an ominous plum glow at the gate.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 2 張底圖 ＋ 6 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_2-2/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_2-2_A_gate.png` | 1254 × 1254 |
| `brave_guy_map_2-2_A_gate_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_2-2_A_gate_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_2-2_A_gate_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_2-2_B_plaza.png` | 1254 × 1254 |
| `brave_guy_map_2-2_B_plaza_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_2-2_B_plaza_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_2-2_B_plaza_mask_water.png` | 1254 × 1254 |

兩張新繪底圖個別以 ImageGen 按通過的 1-1 相機和村落概念圖製作，原生 1254×1254，未拼貼／縮放。A 北口單一、左井有清楚可辨藍色水面，木柵欄和沿邊道具分隔路線；B 南口單一、中央無障礙，北牆神社門確實關閉，兩側梅紫火盆偏洋紅，效果層可避免再加飽和度。A 北口畫布邊約 x=514–740；B 南口約 x=457–797，B 較寬；請以中央共同路幅對接。6 張遮罩逐像素尺寸一致，純 0/255、無重疊，已逐圖疊查；A 水井水面白、B 無水全黑；植物及局部攀爬藤／花叢分離，燈籠、窗格、火焰為光罩。仍須由 Claude 驗證遊戲內接縫與碰撞，未接 H5。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
