# AR-087 狗狗波特的驚喜：GUI 全局升級

- 狀態：**V1 四頁已認可；49 張獨立 GUI 元件已交付待檢查**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261222_porters_surprise/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_porters_surprise/docs/DESIGN_SYSTEM.md)

## 現況
![狗狗波特的驚喜現況總覽](refs/porters-surprise_board.webp)

單頁大圖在 [refs/porters-surprise/](refs/porters-surprise/)，共 4 頁：01 主頁、02 開泡泡中、03 散步、04 紀錄。

## 不能動
- 波特模型、夜間庭園、七顆星星泡泡
- 藍色開一顆、橘色全開
- 次數用完的奶油金邊對話框

## 要改掉的問題
數字是總覽圖上的頁碼。

- 04 獎品簿是白色方塊，和庭園無關
- 03 散步時只有兩行字，看不出能做什麼
- 01 規則、次數、紀錄三個字太小
- 02 開泡泡時沒有突出最好的獎

## 設計方向
花園繪本：獎品簿像波特的收藏剪貼簿，按鈕像項圈吊牌。

## 第 1 步：升級總覽板
- `porters-surprise_gui_board_v1.png`：把上面 4 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `porters-surprise_gui_01.png` 到 `porters-surprise_gui_04.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 獎品簿：封面、內頁、空狀態
- 散步提示牌與寶物方向標
- 規則、次數、紀錄三個圖示鍵
- 獎品揭曉框：普通與大獎
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` [b778575](https://github.com/mootech-asia/cms_system/commit/b77857560e64ba23cea1f57ab9a8e144532921c8)：四張 780×1688、四張原生 977×1610、總覽、前後比較、設計調用與 QA，共12檔；遠端 head／檔案清單已核對。
- 01 原3D角色、7泡、夜園、Logo、Walk、藍單開橘全開固定，底部規則/次數/紀錄採同形金框項圈吊牌（232×91、390寬116×45.5 CSS px，原SVG圖示、字31px）。02 原開泡泡畫面保留，正式揭曉到最高稀有度時才顯示代表獎牌（既有 Star ticket/Grand prize，原 IMG035 圖集），不代表實際抽獎、不提前揭露。03 原俯視庭園、波特金爪印、原散步及回程文案，花園指示牌，無寶時不加假方向。04 夜色革皮、奶油收藏剪貼簿、原禮盒/原空狀態/20筆/關閉。BB-30 次數用完框不重畫。
- 鎖定原圖同座標逐像素差異0：01 0–1381行、02 0–1291行、03 345–1437行、04 上方0–419行。使用 event-workflow/game-ui-art/mobile-viewport、原場景復貼及縮圖視覺互驗，未接入、未實機測試、未改正式檔／程式或發布；待認可後拆元件。
## 2026-12-26｜獨立 GUI 元件 V1 交付
- 熊隊長認可 V1 四頁；CMS art/gui-2026 提交 [7ee248f](https://github.com/mootech-asia/cms_system/commit/7ee248f3ca5e970d1063e4d4fc1e94b170739fd7)，遠端 63 檔驗證通過。
- 49 真透明無文字 PNG：收藏簿封面／紙頁／標題／空態花環、散步提示／有目標方向／回程、普通／大獎獎牌、原 SVG glyph 與三個同形項圈吊牌、共通輔助鍵三態/控制/非零次視窗。5 原生母圖、總覽、390/320比例/24/44圖示自檢、尺寸九切、提示詞、QA。邊≥10px、三態 alpha 完全一致、空態正中透明，原 IMG035/原 SVG 語意保留。不改程式或正式圖檔。
- 原稿 event/20261222_porters_surprise/assets/source/gui_v2/components/ar087-v1/；讀 [AR087_COMPONENTS_HANDOFF.md](https://github.com/mootech-asia/cms_system/blob/7ee248f3ca5e970d1063e4d4fc1e94b170739fd7/event/20261222_porters_surprise/docs/AR087_COMPONENTS_HANDOFF.md)。鎖定波特 3D/庭園/七泡/藍單開橘全開/原聲音/BB-30/原挖寶光和各落點；無目標不顯方向、真實獎項揭曉才突出大獎。Claude 依 web-preview.py/index 內嵌載入表接入獨立預覽，用測試資料驗證；未實機、未上線。
