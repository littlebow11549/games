# AR-079 GUI 59 件獨立元件｜AR-110 第一項（候選，未接入）

**規格與來源**：依 AR-110 §2.1 和舊 V1 13 頁（50748b3）；V1 尚未逐頁認可，若熊隊長修正則以新版為準。末世魔導＋東方青銅雲雷紋、黑／暗青藍／銅金／冰玉、左上受光、右下切角。金屬邊有精緻折線刻紋，非全版金框；關卡圖和角色圖從透空區由程式另疊；血條／共鳴填色由程式負責。沒有字、數字、商標、七戰鬥鍵、搖桿、角色／地圖／精靈插畫或其他限制素材。

**工具／原稿**：51 件精準可編輯 SVG 母稿由本單新建，Inkscape raster PNG 輸出；5 個徽章和 3 個玉球採 GPT ImageGen 原生 alpha 圖集，保留完整母圖、提示詞、裁圖座標和 PNG。無任何付費點數。母圖位於 components/imagegen-native/，SVG 位於 components/masters/。build.py／finish.py 是原稿再生工具（不被遊戲載入）。

**輸出**：59/59 RGBA PNG、四邊各至少 8 px 完全透明，12 個卡圖孔洞中央完全透明，8 組向量狀態同畫布且外框 alpha bbox 相同。Map marker 四態四種形狀。玉球同 168×168 畫布和中心 (84,84)，不同命中／破裂細節保留。無損原稿；未建立 WebP/runtime。

**接入**：9-slice 順序上、右、下、左（來源 2× 像素，含透明邊）；兩倍圖以 CSS 像素一半顯示，主鍵留至少 30% 語系餘裕；按鈕、標籤、HUD 和選項保持原設計固定高度，橫向拉伸優先，僅大面板按需求可雙向九宮格；中央紋樣維持極低反差。所有狀態由程式切換固定槽位，不動玩法。本文標註的洞是向量基礎 aperture 四角控制區，實際邊角倒角；圖像應位於框下層。

**色票**：主金 #FCEAB5/#D1A350/#936128；暗面 #222F36/#101C29/#0A1520；冰玉 #93E4D5/#223F43/#081D27；失敗 #E18E76/#342B2E/#101820；停用 #3E454A/#202932。現行設計 token 保留，不改 CSS。

**測試**：尺寸、RGBA、透明邊、aperture、狀態對齊、內縮有效、SHA256 逐件見 AR079_components_qa.json。AR079_components_board_v1.png 是 59 件總覽，AR079_390px_readability.png 是 390 px 材質比例靜態合成，非實際遊戲截圖。工具圖示另在板上 24 px 角落縮圖驗視。實際 390/320、三語長文、觸控、安全區及直橫切換待 Claude 接入做真實測試。未上線，不觸及正式檔。

## 完整清單（名稱、尺寸、九宮格、透空區）
| 檔名 | 尺寸 | 上/右/下/左 px | 透空矩形 px（左、上、右、下） |
|---|---|---|---|
| `ew_gui_button_primary_normal.png` | 736×132 | 52/100/52/100 | — |
| `ew_gui_button_primary_pressed.png` | 736×132 | 52/100/52/100 | — |
| `ew_gui_button_primary_disabled.png` | 736×132 | 52/100/52/100 | — |
| `ew_gui_button_secondary_normal.png` | 368×112 | 44/100/44/100 | — |
| `ew_gui_button_secondary_pressed.png` | 368×112 | 44/100/44/100 | — |
| `ew_gui_button_secondary_disabled.png` | 368×112 | 44/100/44/100 | — |
| `ew_gui_button_tool_normal.png` | 104×104 | 固定尺寸 | — |
| `ew_gui_button_tool_pressed.png` | 104×104 | 固定尺寸 | — |
| `ew_gui_button_tool_disabled.png` | 104×104 | 固定尺寸 | — |
| `ew_gui_icon_back.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_icon_settings.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_icon_music.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_icon_replay.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_icon_pause.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_icon_close.png` | 192×192 | 固定尺寸 | — |
| `ew_gui_option_selected.png` | 240×104 | 41/80/41/80 | — |
| `ew_gui_option_normal.png` | 240×104 | 41/80/41/80 | — |
| `ew_gui_option_disabled.png` | 240×104 | 41/80/41/80 | — |
| `ew_gui_toggle_on.png` | 144×80 | 固定尺寸 | — |
| `ew_gui_toggle_off.png` | 144×80 | 固定尺寸 | — |
| `ew_gui_slider_track.png` | 316×28 | 9/24/9/24 | — |
| `ew_gui_slider_knob.png` | 44×68 | 固定尺寸 | — |
| `ew_gui_panel_window.png` | 784×784 | 82/94/82/94 | — |
| `ew_gui_panel_defeat.png` | 784×784 | 82/94/82/94 | — |
| `ew_gui_panel_dialogue.png` | 784×256 | 74/94/74/94 | — |
| `ew_gui_banner_victory.png` | 784×256 | 77/96/77/96 | — |
| `ew_gui_banner_defeat.png` | 784×256 | 77/96/77/96 | — |
| `ew_gui_map_marker_locked.png` | 160×160 | 固定尺寸 | — |
| `ew_gui_map_marker_available.png` | 160×160 | 固定尺寸 | — |
| `ew_gui_map_marker_current.png` | 160×160 | 固定尺寸 | — |
| `ew_gui_map_marker_cleared.png` | 160×160 | 固定尺寸 | — |
| `ew_gui_map_label.png` | 256×80 | 32/85/32/85 | — |
| `ew_gui_stage_normal_selected.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_stage_normal_available.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_stage_normal_locked.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_stage_boss_selected.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_stage_boss_available.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_stage_boss_locked.png` | 368×184 | 固定尺寸 | 25,61,343,156 |
| `ew_gui_hero_selected.png` | 224×304 | 固定尺寸 | 29,28,196,223 |
| `ew_gui_hero_available.png` | 224×304 | 固定尺寸 | 29,28,196,223 |
| `ew_gui_hero_locked.png` | 224×304 | 固定尺寸 | 29,28,196,223 |
| `ew_gui_blessing_common.png` | 736×336 | 固定尺寸 | 27,27,260,309 |
| `ew_gui_blessing_rare.png` | 736×336 | 固定尺寸 | 27,27,260,309 |
| `ew_gui_blessing_legendary.png` | 736×336 | 固定尺寸 | 27,27,260,309 |
| `ew_gui_hud_ally.png` | 224×88 | 35/74/35/74 | — |
| `ew_gui_hud_objective.png` | 528×72 | 28/100/28/100 | — |
| `ew_gui_hud_room.png` | 184×64 | 11/40/11/40 | — |
| `ew_gui_hud_boss.png` | 528×96 | 38/100/38/100 | — |
| `ew_gui_hud_minimap.png` | 232×160 | 固定尺寸 | — |
| `ew_gui_duel_status.png` | 672×104 | 41/100/41/100 | — |
| `ew_gui_duel_hint.png` | 672×56 | 11/40/11/40 | — |
| `ew_gui_seal_mission.png` | 320×320 | 固定尺寸 | — |
| `ew_gui_seal_pause.png` | 320×320 | 固定尺寸 | — |
| `ew_gui_seal_blessing.png` | 320×320 | 固定尺寸 | — |
| `ew_gui_seal_victory.png` | 320×320 | 固定尺寸 | — |
| `ew_gui_seal_defeat.png` | 320×320 | 固定尺寸 | — |
| `ew_gui_orb_normal.png` | 168×168 | 固定尺寸 | — |
| `ew_gui_orb_hit.png` | 168×168 | 固定尺寸 | — |
| `ew_gui_orb_miss.png` | 168×168 | 固定尺寸 | — |

## 設計調用紀錄
# AR-079 設計調用紀錄
美術 ④，AR-110 §2.1（V1 未逐頁認可，元件候選）。關鍵一刻：玩家判讀任務、當前關、隊員／祝福、成功／失敗、暫停，無需從背景辨字。V1 13 頁是 visual baseline。
查閱：共用 skill-library README、projects/games.md、threejs-game-ui-designer、game-ui-art、mobile-viewport；Games AGENTS、game-library/README、AR-091、AR-079、AR-110、無盡之戰 DESIGN_SYSTEM 與 V1。
採用：N02/N16/N19／game-ui-art 簽名形狀（右下切角，左上短折角）、一致左上受光／銅金與冰玉金屬質感、色票索引、9-slice。threejs-game-ui-designer：本案只交零文字圖，精確狀態尺寸，HUD 壓薄。mobile-viewport：390px 等效尺寸總覽、24px icon 樣；實機、觸控、最長語系由 Claude 接入後複驗。
看過不用：動態、玩法、WebGL 背景、音訊、貼圖生成與模型，皆不在本案；不變更程式。
工具：ImageGen 雕飾徽章／玉球，授權 0 點；向量母檔設計（精確框、切角、留白、透明洞、各態對齊），Inkscape 原生 PNG raster export；自行檢查 alpha 與尺寸。保留母稿，不覆蓋任何正式圖。


## 交接給 Claude
請先 fetch 合併最新版，讀 AR-110、AR-079 與本 README；把 59 個候選素材按清單插槽拆分到預覽，不重畫已定案角色、世界地圖、七戰鬥鍵。接入後以同樣頁碼和順序拍 13 頁實機圖，確認 390px 可讀性、九宮格長短語系、安全區與透明孔，再交熊隊長逐頁確認；未確認不可切正式。