# AR-120｜勇氣超人道具原稿

狀態：24/24 原稿候選已製作、中央檢查；未接入正式遊戲。0 點（無 Tripo、無 3D）。

## 規格與檔名
| 編號 | 道具／貼面 | 檔名 | 尺寸 |
|---|---|---|---|
| A01 | 情勒賓果卡 | [brave_guy_item_own_angel_toss_v1.png](brave_guy_item_own_angel_toss_v1.png) | 1024×1024 |
| A02 | 小丑驚喜盒 | [brave_guy_item_own_angel_bomb_v1.png](brave_guy_item_own_angel_bomb_v1.png) | 1024×1024 |
| A03 | 馬戲團大彩球 | [brave_guy_item_own_angel_roll_v1.png](brave_guy_item_own_angel_roll_v1.png) | 1024×1024 |
| A04 | 打翻的泡泡水 | [brave_guy_item_own_angel_slip_v1.png](brave_guy_item_own_angel_slip_v1.png) | 1024×1024 |
| A05 | 請稍候立牌 | [brave_guy_item_own_angel_decoy_v1.png](brave_guy_item_own_angel_decoy_v1.png) | 1024×1024 |
| B01 | 我很失望便條 | [brave_guy_item_own_nightmare_toss_v1.png](brave_guy_item_own_nightmare_toss_v1.png) | 1024×1024 |
| B02 | 翻舊帳帳本 | [brave_guy_item_own_nightmare_bomb_v1.png](brave_guy_item_own_nightmare_bomb_v1.png) | 1024×1024 |
| B03 | 情緒包袱行李箱 | [brave_guy_item_own_nightmare_roll_v1.png](brave_guy_item_own_nightmare_roll_v1.png) | 1024×1024 |
| B04 | 打翻的心靈雞湯 | [brave_guy_item_own_nightmare_slip_v1.png](brave_guy_item_own_nightmare_slip_v1.png) | 1024×1024 |
| B05 | 都是為你好禮物 | [brave_guy_item_own_nightmare_decoy_v1.png](brave_guy_item_own_nightmare_decoy_v1.png) | 1024×1024 |
| C01 | 超商鮭魚飯糰 | [brave_guy_item_own_food_riceball_v1.png](brave_guy_item_own_food_riceball_v1.png) | 1024×1024 |
| C02 | 得來速炸雞桶 | [brave_guy_item_own_food_chicken_v1.png](brave_guy_item_own_food_chicken_v1.png) | 1024×1024 |
| C03 | 雞腿便當 | [brave_guy_item_own_food_bento_v1.png](brave_guy_item_own_food_bento_v1.png) | 1024×1024 |
| C04 | 福利社麵包 | [brave_guy_item_own_food_bun_v1.png](brave_guy_item_own_food_bun_v1.png) | 1024×1024 |
| C05 | 熱可可 | [brave_guy_item_own_food_cocoa_v1.png](brave_guy_item_own_food_cocoa_v1.png) | 1024×1024 |
| P01 | 賓果卡正面 | [brave_guy_item_print_bingo_v1.png](brave_guy_item_print_bingo_v1.png) | 640×800 |
| P02 | 驚喜盒側面 | [brave_guy_item_print_jackbox_v1.png](brave_guy_item_print_jackbox_v1.png) | 512×512 |
| P03 | 彩球圓柱展開 | [brave_guy_item_print_circusball_v1.png](brave_guy_item_print_circusball_v1.png) | 2048×1024 |
| P04 | 帳本封面 | [brave_guy_item_print_ledger_v1.png](brave_guy_item_print_ledger_v1.png) | 768×960 |
| P05 | 行李箱正面 | [brave_guy_item_print_suitcase_v1.png](brave_guy_item_print_suitcase_v1.png) | 768×640 |
| P06 | 禮物包裝紙 | [brave_guy_item_print_giftwrap_v1.png](brave_guy_item_print_giftwrap_v1.png) | 512×512 |
| P07 | 馬克杯 | [brave_guy_item_print_mug_v1.png](brave_guy_item_print_mug_v1.png) | 1024×512 |
| P08 | 炸雞桶 | [brave_guy_item_print_chickenbucket_v1.png](brave_guy_item_print_chickenbucket_v1.png) | 1024×256 |
| P09 | 飯糰包裝正面 | [brave_guy_item_print_riceball_v1.png](brave_guy_item_print_riceball_v1.png) | 1280×1024 |

## 參考、工具與提示詞
- 需求單：docs/art-requests/2026-12-29_brave-guy-own-items.md；models.jpg、in-game.jpg，現行 AR-078、AR-116，角色正式造型。
- 主圖：15 張個別 ImageGen 原生圖，下採樣、透明邊界整理並等比置中；保留原生檔於 records/*/native/，沒有以插值增加細節。
- 貼圖：9 張平面 SVG master，以既有主圖的印刷面重畫成正面／等距展開，另轉成精確尺寸 RGB PNG。
- 提示詞： [小天使](records/angel/PROMPTS.md)／[惡夢](records/nightmare/PROMPTS.md)／[共用補血](records/food/PROMPTS.md)。
- [設計調用紀錄](records/DESIGN_INVOCATION.md)。

## 預覽與 QA
- [15 件總覽](AR120_items_overview.jpg)／[9 張貼圖](AR120_prints_overview.jpg)；[日景](AR120_day_390x844.png)／[夜景](AR120_night_390x844.png)，使用原 AR116 場景底圖組合，不是新遊戲實機截圖。
- [QA.json](QA.json)：24/24 尺寸、15/15 透明 RGBA（至少 68px 安全邊）、9/9 全不透明、P03/P07/P08 左右像素相同、P06 四邊像素相同。另目視 58px、文字留白、飯糰完整包裝及炸雞桶無品牌。
- **已知缺口**：還沒有貼入既有模型或 runtime、尚無實機操作或實體手機驗證。正式程式、材質、音效、玩法一律未變更；接入時核對 UV 朝向/三語字區與實機一致性。
