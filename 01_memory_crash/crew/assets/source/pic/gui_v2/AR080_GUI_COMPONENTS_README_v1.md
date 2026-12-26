# AR-080｜小巴隊長獨立 GUI 元件 v1（待審）
不更動程式、正式 runtime、角色、Logo、五章 60 關、七道具、共用數字與單獨挑戰按鈕。延續已認可的 V3 / V4：深靛藍船艙、柔和藍光，金色主操作，模式紫／藍／粉，狂熱金。這批是新圖素材，尚未接入。
 
## 交付
- 58 張獨立 RGBA PNG：`components/ui-v1/`。原生圖四張：`ar080-native-gui-components-v1/`。
- `AR080_GUI_COMPONENTS_REVIEW_v1.png`、`AR080_GUI_COMPONENTS_SCALE_QA_v1.png`：元件總覽和 390/320px 靜態比例（不是實機）。
- `AR080_GUI_COMPONENTS_METRICS_v1.json`：各圖畫布、實際 alpha 範圍、建議 9-slice（top/right/bottom/left，以原圖 px 計）。
- `AR080_GUI_COMPONENTS_QA_v1.json`：SHA256、數量、真透明與同形狀狀態驗證。
- `AR080_GUI_COMPONENTS_PROMPTS_v1.json`：母圖提示詞。GPT ImageGen 原生生成、Pillow/NumPy/Scipy 切圖、保留透明、色相及狀態衍生，無使用需另扣點的外部服務。
 
## 接入建議（Claude，待熊隊長通過）
- 頂底船艙光帶 `hull_*`：直／橫版各 2 張；覆蓋在原有介面非互動裝飾層，保留安全區和原有互動座標，不遮住標題或操作。
- `nameplate_*` / `goal_*` / `combo_housing_*` / `combo_fill_*`：三種模式對應 memory/tap/swipe；goal normal/done/low、combo frenzy 金。進度只由程式裁切填色，不拉歪端點。所有數字沿用共用系統。對應原有 `#game .bar b`、`.goal`、`#combo` 與 `#combo i`。
- `board_frame_*`：獨立透明外環，中央開孔；依舊棋盤實際尺寸外圍套 9-slice，禁止縮小可點格或遮住邊緣。模式與 frenzy 金色只換資產。
- `intro_plate_*`、`chapter_plaque`、`modal_panel`：提示牌、篇章、暫停/說明/結算共用深色面板。獎勵星使用獨立 `star_earned/unearned`，不得把文字與數字合成進去。
- `button_primary_*`、`button_secondary_*`：normal/pressed/disabled 使用同畫布及相同 alpha，文字由原程式排。金色按鈕用深靛文字，深藍按鈕用白字；需實測 WCAG 對比。 `icon_*` 常用關閉、暫停、設定、前後頁、空白底，可獨立搭配語系文字，觸控至少 44×44 CSS px；`toggle_on/off` 開關，狀態仍由程式控制。
- `station_ring_*` 只是地標狀態環。normal/current/pressed/clear 不替換既有 60 座地標，不新增鎖關機制。
 
## QA 與驗收
58 張皆透明 PNG；可見內容與畫布邊至少 10px；按鈕及 icon 的三態 alpha 完全一致；四款棋盤框中央透明。用 320/390 寬靜態底板及 24px / 44px 圖示檢視，未實際部署、未測實機；9-slice 數值是初始建議，Claude 接入後需要 320、390 CSS px 與桌機 Chrome 檢查三語、標題不遮擋、棋盤格與觸控座標一致、回合與倒數不移位、鍵盤 focus、禁用時不觸發。只在使用者認可後接入預覽，再由使用者確認正式版。
