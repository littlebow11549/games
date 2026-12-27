# AR-110 還沒做的美術總單（給 Kevin）

- 日期：2026-12-27。依據：使用者要求「把還沒做的一次發需求」
- 主責：Kevin；接入與檢查：Claude；定案：使用者
- 付費：**0 點**。任何會扣點的步驟都先報價，等使用者同意
- 交付分支：`claude/fervent-ride-4h0vjm`。先 fetch、合併最新版再推，不可 force push
- 這張單管「做什麼、順序、能不能開工」。細規格在各張原單；兩邊不同時，以這張為準

## 1. 做法
- 照第 2 節順序做，**每一項做完就推，不用等使用者回覆，直接接下一項**。
- 第 3 節要等使用者認可代表樣才能開工。使用者說通過，就照第 3 節直接做，不另開新單。
- 每一項交件：原稿、README（工具、提示詞、已知問題）、一張總覽圖、尺寸檢查結果、提交編號。

## 2. 現在就做
| 順序 | 編號 | 遊戲 | 內容 | 數量 |
|---|---|---|---|---|
| 1 | AR-079 | 無盡之戰 | GUI 透明元件 | 59 張 |
| 2 | AR-082 | 遊戲中心 | GUI 元件，修正第 3 頁總覽 | 11 張＋1 頁 |
| 3 | AR-107 | 無盡之戰 | 3-2、4-1、4-2 場景目標畫面 | 3 張 |
| 4 | AR-101 | 星之旅途 | 陶阿圓 T 字四視圖、平底鍋三視圖 | 2 張 |
| 5 | AR-110 | 全部 | 點數估價表 | 1 份 |

### 2.1 AR-079 無盡之戰 GUI 元件
- 樣子以 [V1 總覽](../../03_endless_war/assets/source/pic/gui_v2/endless-war_gui_board_v1.png) 與 13 張單頁為準。使用者還沒有逐頁認可；之後若有修改，以修改為準。
- 資料夾：`03_endless_war/assets/source/pic/gui_v2/components/`。檔名：`ew_gui_名稱_狀態.png`。
- 尺寸是兩倍圖，已含四邊各 8 px 透明邊。標「可拉」的附四邊不可拉伸寬度（px），花紋不要放在會被拉長的中段。

| 類別 | 檔名 | 狀態 | 尺寸 | 張數 | 出現頁 |
|---|---|---|---|---|---|
| 主要鍵 | `button_primary` | normal、pressed、disabled | 736 × 132，可拉 | 3 | 01、03、04、06、08、11、12 |
| 次要鍵 | `button_secondary` | normal、pressed、disabled | 368 × 112，可拉 | 3 | 04、06、11、12 |
| 工具鍵底 | `button_tool` | normal、pressed、disabled | 104 × 104 | 3 | 01–05、07、10、13 |
| 工具圖示 | `icon_back`、`icon_settings`、`icon_music`、`icon_replay`、`icon_pause`、`icon_close` | 單一 | 192 × 192 | 6 | 同上 |
| 選項鍵 | `option` | selected、normal、disabled | 240 × 104，可拉 | 3 | 08 語言、難度 |
| 開關 | `toggle` | on、off | 144 × 80 | 2 | 08 |
| 音量條 | `slider_track`、`slider_knob` | 單一 | 316 × 28 可拉、44 × 68 | 2 | 08 |
| 視窗底板 | `panel_window`、`panel_defeat` | 單一 | 784 × 784，可拉 | 2 | 04、06、08、09、11；失敗用於 12 |
| 對話底板 | `panel_dialogue` | 單一 | 784 × 256，可拉 | 1 | 05 |
| 視窗徽章 | `seal_mission`、`seal_pause`、`seal_blessing`、`seal_victory`、`seal_defeat` | 單一 | 320 × 320 | 5 | 06、08、09、11、12 |
| 結算橫幅 | `banner_victory`、`banner_defeat` | 單一，不含徽章 | 784 × 256 | 2 | 11、12 |
| 地圖標記 | `map_marker` | locked、available、current、cleared | 160 × 160 | 4 | 02 |
| 地名牌 | `map_label` | 單一 | 256 × 80，可拉 | 1 | 02 |
| 關卡卡框 | `stage_normal`、`stage_boss` | selected、available、locked | 368 × 184，圖片區透空 | 6 | 03 |
| 隊員卡框 | `hero` | selected、available、locked | 224 × 304，頭像區透空 | 3 | 04 |
| 祝福卡框 | `blessing_common`、`blessing_rare`、`blessing_legendary` | 單一 | 736 × 336，插畫區透空 | 3 | 09 |
| 戰鬥資訊框 | `hud_ally`、`hud_objective`、`hud_room`、`hud_boss`、`hud_minimap` | 單一 | 224 × 88、528 × 72、184 × 64、528 × 96、232 × 160；前四個可拉 | 5 | 07、10 |
| 對決玉球 | `orb` | normal、hit、miss | 168 × 168 | 3 | 13 |
| 對決框 | `duel_status`、`duel_hint` | 單一 | 672 × 104、672 × 56，可拉 | 2 | 13 |

**注意**
- 地圖四態和關卡三態要靠形狀分辨，不能只換顏色。
- 戰鬥資訊框要細，不能比現況更擋畫面。血條、共鳴條的填色由程式畫。
- 不交：七顆戰鬥鍵、搖桿、精靈插畫、角色頭像、地圖原畫、字標。這些沿用現有的。

### 2.2 AR-082 遊戲中心
- 樣子以 [V1 總覽](../../assets/source/pic/gui_v2/game-center_gui_board_v1.png) 為準，同樣還沒有逐頁認可。
- **第 3 頁要改**：最後一張卡是「記憶水晶」，現在遊戲中心上架的是**衝啊小巴隊長**。圖用現役的巴哥封面 `assets/runtime/pic/stage/memory-crash_pug.webp`，字標用 `01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_zh-Hant.webp`。另存 `game-center_gui_03_v2.png`，總覽另存 `game-center_gui_board_v2.png`。
- 資料夾：`assets/source/pic/gui_v2/components/`。檔名：`gc_gui_名稱.png`。

| 類別 | 檔名 | 尺寸 | 張數 |
|---|---|---|---|
| 分類圖示 | `icon_all`、`icon_favorites`、`icon_lucky`、`icon_action`、`icon_puzzle`、`icon_memory`、`icon_casual`、`icon_idle` | 192 × 192，單色白、透明底 | 8 |
| 最愛愛心 | `heart_off`、`heart_on` | 192 × 192 | 2 |
| 空狀態插圖 | `empty_favorites`：還沒有加最愛時顯示。不用現有角色 | 720 × 480 | 1 |

按鈕、卡片底、分類列、輪播圓點由程式畫，不用交圖。

### 2.3 AR-107 場景目標畫面第 1 批
照 [AR-107](2026-12-26_endless-war_3-2_4-1_4-2.md) 第 2 節：`ew3_target_3-2_summit.png`、`ew4_target_4-1_pit.png`、`ew4_target_4-2_boss.png`。

### 2.4 AR-101 陶阿圓
照 [AR-101](2026-12-25_star-journey-heroes-3d.md) 第 2 節第 1 步，只做圖，不生成模型：
- `docs/art-requests/refs/ar101-star-heroes/pot_turnaround_v1.png`：T 字四視圖，正、左側、背、右側
- `docs/art-requests/refs/ar101-star-heroes/pot_pan_v1.png`：大平底鍋三視圖

### 2.5 點數估價表
`docs/art-requests/2026-12-27_points-quote.md`，一列一項，寫明工具、單價、次數、上限、目前餘額，讓使用者一次決定。**只報價，不生成。**

| 項目 | 需求單 |
|---|---|
| 星之旅途四人模型與綁骨 | AR-101 |
| 勇氣超人村屋、看台模型。金庫門已由程式做好，不報 | AR-071 P02、P03 |
| 守護獸五隻。夔、燭龍和首領共用母模，只算一次 | AR-076、AR-052 |
| 嚴烈、狍鴞、礦工、核心守衛模型 | AR-052、AR-103 |
| 兔比、聖誕女孩、小巴綁骨與嘴部 | AR-066 |

已有原模的不要重新生成。報價前先查倉庫和 Tripo 歷史。

## 3. 使用者認可代表樣後，直接接著做
| 等哪個代表樣 | 通過後做 | 數量 |
|---|---|---|
| AR-107 第 1 批三張（本單 2.3） | 其餘目標畫面 6 張、景物設定圖 9 件 | 15 |
| AR-103 第 1 批五張（已交） | 其餘目標畫面 6 張、景物設定圖 6 件。**8 張材質貼圖不用畫**，EW-TEX-01 已做 | 12 |
| AR-075 2A 三張魔王場地（已交） | 2B 氛圍素材 18 張 | 18 |
| AR-072 牆、地、黃銅 V2（已交） | 3-6 其餘：`banner_treasury`、`trim_stone_pillar`、`trim_stone_wainscot`、`trim_stone_cornice`、`ceiling_beam_3-6`、`light_panel`、`surround_stone`、`kerb_stone`、`mat_metal` | 9 |
| AR-071 P01–P03 設定圖（已交） | P04–P21 設定圖，一個編號一張 | 18 |
| AR-076 夔四視圖（已交） | 九尾狐、文鰩、旋龜四視圖。燭龍沿用 AR-103 那張 | 3 |
| AR-101 陶阿圓四視圖（本單 2.4） | 貝恩霍夫、岑向野、溫小扣四視圖與武器圖 | 6 |
| AR-066 兔比、聖誕女孩兩段動作（已交） | 先修臉部和衣襬拉伸，再做其餘動作 | 照原單 |

**AR-072 注意**：勇氣超人 16 關新版材質已經是正式預設（AR-075-M1，12 張共用貼圖，含木材、黃銅、石材、牆面）。原單第 2 到 4 批**先不要畫**，避免重複。3-6 四面沒有窗，不用窗景圖。

## 4. 不要做
- **AR-081 記憶水晶 GUI**：先不做。遊戲已由衝啊小巴隊長取代，舊網址會自動轉過去。已交的總覽保留，不拆元件；使用者要恢復時另行通知。
- **全部音訊**（AR-092 到 AR-099，以及 AR-103、AR-107 的音效）：使用者指示排後，不生成、不扣點。
- 魔法陣、招式與預警特效：由特效組處理。
- 8 款活動、勇氣超人、星之旅途、衝啊小巴隊長的 GUI：已上線，不重做。
- 遊戲中心小巴封面：使用者已選回舊巴哥圖。

## 5. 共通規格
- GUI 照 [AR-091](gui-2026/README.md) 第 3 到 6 節：PNG 真透明、不含文字數字、各狀態同尺寸同位置、按鈕留 30% 文字餘裕。
- 目標畫面 941 × 1672，景物設定圖 1536 × 1024，無字。
- 不改玩法、機率、程式與正式圖檔。不覆蓋舊檔，改版另存新版號。
- 不得出現模仿其他品牌、影集或作品的識別元素。

## 6. Claude 收件後
檢查尺寸、透明邊、狀態對齊、390 寬可讀性，接成預覽版並拍實機圖。使用者看過才上正式版。

## 設計調用紀錄
讀了 AR-079、082、101、103、107、071、072、075、076、066 原單與各批交付紀錄、遊戲中心現行遊戲清單。沒有生成圖，沒有扣點。


## 7. 交付進度（2026-12-27，依序續做）
- 第 1 項 AR-079：59/59 PNG 獨立元件候選已歸檔，51 SVG 母稿、ImageGen 兩張母圖／8 個元件、README、QA、總覽一併交付。詳見 [交付清單](../../03_endless_war/assets/source/pic/gui_v2/README_AR079_components_v1.md)；未接入、未上線、零點。直接續第 2 項。

- 第 2 項 AR-082：11/11 PNG 獨立元件候選（8 白分類、2 愛心、1 空狀態），10 SVG 原稿與 ImageGen 原圖／提示詞；第 3 頁末卡依指定現役小巴封面及繁中 Logo 修正，另存 03_v2、board_v2，01/02 及其餘卡片未動。見 [交件清單與 QA](../../assets/source/pic/gui_v2/README_AR082_components_v1.md)。未接入、未上線、零點。直接續第 3 項。

- 第 3 項 AR-107：3/3 場景目標候選已交；均 941×1672，原始生成圖與精確規格及靜態 390px 對照、幾何疊圖、量測、提示詞已存於 [交付清單與 QA](../../03_endless_war/assets/source/pic/level3-4/README_AR107_batch1.md)。4-2 管口修版仍有小量圖像重繪輪廓誤差，接入鎖原精確幾何；待熊隊長認可第 1 批，未接入、未上線、零點。直接續第 4 項。

- 第 4 項 AR-101：陶阿圓 T 字四視圖、平底鍋三視圖 2/2 原生設定圖候選已交；[總覽與完整 QA](refs/ar101-star-heroes/README.md)。未生成模型、未扣點，其他 3 人 6 張待熊隊長認可，依序續第 5 項點數估價（只報價）。
- 第 5 項估價已交：[點數估價](2026-12-27_points-quote.md)｜第 5 項：11 個新母模、7 個可能適用 Human 綁骨，4K 條件式暫估 910 點；現有餘額 2,890 點；本次扣點 0。已重用或停用者不重複計價；4K 確切費用及逐筆生成尚待使用者核准。不動模型、程式或正式版。第 1–5 項交件完成，其餘依總單 §3 等代表樣認可。

## AR-082 接入補記（2026-12-27）
依熊隊長指示 GPT 接手 Claude：11/11 元件已完成 opt-in 遊戲中心預覽 ?gui=ar082，見 [接入與實測](../handoffs/2026-12-27-ar082-preview.md)；待認可才正式。不追加扣點。


## AR-107 §3 後續交付（2026-12-27）
- 第 1 批 V2 已認可正式；依使用者「繼續」，第 2 批 15/15（其餘 6 張目標、9 件景物三視/狀態設定）已交候選。[交件及 QA](../../03_endless_war/assets/source/pic/level3-4/README_AR107_batch2.md)，零點，未接入、未變更正式版；音效不做，其餘代表樣仍依原授權。


AR-107 §3：熊隊長已確認正式，本批六房真材質與動態已直接發布候選 commit 版本 20261227ar107b2。公開驗證後回報；九件景物設定已實際用於既有物件材質/局部雕飾，不是新增九個 GLB。 [接入交接](../handoffs/2026-12-27-ar107-batch2-release.md)；其他未認可 GUI／音效不動。
