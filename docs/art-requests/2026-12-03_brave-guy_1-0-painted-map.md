# AR-003｜勇氣超人 1-0「宿舍房間」手繪地圖

- 狀態：**檢查完成，已接進遊戲預覽（?scene=painted），待使用者驗收**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene01_1-0_dorm_concept.webp`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_1-0/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 1-0「宿舍房間」——不想面對今天。
- 拼法：房間由南往北串成一條：A → B（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 1-1 花瓣圖集（不用畫）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_1-0_A_bedroom.png` | A 臥室（起點，第 1 波） | 北 | 照概念圖的可愛宿舍：床、書桌、衣櫃、書架都貼牆擺；地毯、檯燈、窗戶灑進光。中央淨空。 |
| `brave_guy_map_1-0_B_lounge.png` | B 宿舍交誼廳（第 2 波，出口） | 南 | 沙發、矮書櫃、懶骨頭、盆栽排成兩道矮牆，隔出 S 形走道；北牆中央是發光的房門（出口焦點，畫成牆上的門，不開口）。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text

```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 2 張底圖 ＋ 6 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_1-0/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_1-0_A_bedroom.png` | 1254 × 1254 |
| `brave_guy_map_1-0_A_bedroom_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-0_A_bedroom_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-0_A_bedroom_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_1-0_B_lounge.png` | 1254 × 1254 |
| `brave_guy_map_1-0_B_lounge_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-0_B_lounge_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-0_B_lounge_mask_water.png` | 1254 × 1254 |

- 底圖：用原宿舍概念圖作配色、材質與道具參考，用 1-1 成品作俯視畫法參考；分開直接生成原生方圖，無縮放、拼貼或重繪舊關。A 北口延伸至畫布邊，中央月毯平貼地面，床、書桌與收納靠牆；B 南口延伸至畫布邊，兩組家具錯開形成 S 形走道，北牆出口為閉合的發光房門。無文字、UI、可遊玩角色或浮水印；A 書架有概念圖同款玩偶（非場上動物）。
- 遮罩：逐張疊圖目視核查，三層均為純 0／255，尺寸與底圖相同且不重疊；無水面的兩張水遮罩皆全黑。植被與三角布旗走 foliage；燈罩、透光窗與門底亮縫走 light。沿用 1-1 既有花瓣圖集。
- 接手：A 北口在畫布邊約 x=522–735，B 南口約 x=480–799；B 較寬，接圖時將共同通行區置中，請實際確認 A→B 接縫、B 的 S 形走道碰撞和北牆出口觸發。未接 H5，未改程式或正式版。

## Claude 檢查結果｜2026-12-03
- 畫風、配色與 1-1 一致；無文字、浮水印；遮罩尺寸正確、純黑白。
- 小落差（不退件）：B 的門底亮縫與兩盞壁燈沒畫進 light 遮罩，所以不會呼吸閃爍；S 形走道偏寬鬆（家具只佔半邊），玩起來接近開放房間。
- 已接入：`tools/build_painted_map.py 1-0` 產出 `assets/runtime/stage-art/painted_1-0.*`，碰撞以木地板顏色＋家具框判定；A→B 一道光牆，第 1 波清完才開。
