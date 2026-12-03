# AR-015｜勇氣超人 3-6「財務部與年終帳」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene14_3-6_finance_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-6/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-6「財務部與年終帳」——又是過路費。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：需要新圖集：金幣與收據（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-6_A_files.png` | A 財務走廊（起點，第 1 波） | 北 | 深色木檔案櫃排成走道迷宮，黃銅欄杆收邊。 |
| `brave_guy_map_3-6_B_tollgate.png` | B 帳務室（第 2 波） | 南、北 | 收費站式的柵欄桿、櫃台、硬幣堆與空白收據隔出路線，有一條死路，盡頭放發光的帳本。 |
| `brave_guy_map_3-6_C_vault.png` | C 金庫前（狂潮＋魔王） | 南 | 北側圓形銀行金庫門半開，透出金光（焦點）；大理石地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a finance department with a recessed bank vault door at the top centre, rows of filing cabinets
along the sides, brass railings, marble floor, small stacks of coins and blank receipts, a toll-gate
style barrier arm (pun on "toll fee").
Palette 60% cream marble / 30% warm brass and dark wood cabinets / 10% red ledger covers.
Materials: marble, brass, steel vault, paper.
Lighting: cool ceiling light, warm brass reflections and a golden glow from the open vault.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-6/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-6_A_files.png` | 1254 × 1254 |
| `brave_guy_map_3-6_A_files_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-6_A_files_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-6_A_files_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-6_B_tollgate.png` | 1254 × 1254 |
| `brave_guy_map_3-6_B_tollgate_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-6_B_tollgate_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-6_B_tollgate_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-6_C_vault.png` | 1254 × 1254 |
| `brave_guy_map_3-6_C_vault_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-6_C_vault_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-6_C_vault_mask_water.png` | 1254 × 1254 |

- 3 張原生正方形 1254×1254 底圖，逐張直接生成，未縮放、未拼貼。奶油大理石、深木檔案櫃、黃銅欄杆、紅帳本、空白收據與暖色重點光一致；為確保導光對位採比概念圖更暖的環境光，且三張都有外緣植栽，整合時可用較冷的關卡濾色壓回概念圖氣氛。無可讀文字、人物、UI。
- A 北口約 x=511–746，B 南口約 x=512–746、北口約 x=512–745，C 南口約 x=492–759；B 的西區櫃台已縮短，和東區帳本櫃的主要通路約 170–190 px。右側帳本凹位接入後是死路；兩支柵欄只在西側，勿把它們放進主要通行區。C 北側金庫半開但嵌於石牆，牆後的淺石路僅為背景、不可延伸為出口；C 中央淨空。
- 每張三層遮罩純 0／255、不重疊、與底圖同尺寸；無水，water 全黑；foliage 取外緣葉叢、盆栽和旗幟，light 取燈體、金庫內光與 B 帳本光。已核對原圖疊圖。尚未接 H5，動線與遮罩播放效果須整合驗證；飄落物使用 AR-018 金幣與收據。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
