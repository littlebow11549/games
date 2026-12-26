# AR-088 喵來神掌：GUI 全局升級

- 狀態：**V1 已認可，40 張獨立元件已交待檢查（CMS 0b74c6b）**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261223_meow_palm/source/images/meow_palm_SRC069_gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261223_meow_palm/docs/DESIGN_SYSTEM.md)

## 現況
![喵來神掌現況總覽](refs/meow-palm_board.webp)

單頁大圖在 [refs/meow-palm/](refs/meow-palm/)，共 5 頁：01 投幣、02 選場地、03 對戰、04 暫停、05 紀錄。

## 不能動
- 紅漆、金屬、燈泡的復古機台
- 已核定的紋章、寶箱、招式鈕、模式鍵
- 準心與戰鬥按鍵的位置

## 要改掉的問題
數字是總覽圖上的頁碼。

- 05 紀錄頁的篩選是一般表單，日期欄還是瀏覽器原樣
- 05 沒有紀錄時一大片空
- 04 暫停視窗的米色和其他頁的深藍不同
- 01 投幣頁一次出現太多入口

## 設計方向
這款完成度最高，只把紀錄、暫停、設定補到和投幣頁一樣好，不重做整款。

## 第 1 步：升級總覽板
- `meow-palm_gui_board_v1.png`：把上面 5 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `meow-palm_gui_01.png` 到 `meow-palm_gui_05.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 紀錄頁篩選列：選單、輸入、日期
- 一筆戰績的計分條
- 無紀錄插圖
- 暫停與設定視窗的機台面板
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。
 

## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` [f1408a6](https://github.com/mootech-asia/cms_system/commit/f1408a698f92c54ff1844956e5477d572ee95f88)：`event/20261223_meow_palm/source/images/meow_palm_SRC069_gui_v2/`，5頁 780×1688、總覽、2張原生、前後比較、設計調用＋QA 共11檔。main 與 art 分支現有 SRC 至068，核驗069新檔及遠端提交。
- 01 只將現有 History 次要入口改深藍（差分限原按鍵 14537 px），保持幣／CREDIT／投幣／模式／五導航；02 選場與 03 對戰依「不重做整款」要求完全保留，原圖逐像素差異0，原準心/HUD/模式/技能/場景不改。
- 04 深藍織紋＋復古紅漆金屬面板，Resume 亮紅、Back to menu 深藍、原 Sound ON icon/狀態，原上下實際場景零差異。此4頁暫停內現有設定條亦統一，不另造非五頁的 Settings 畫面。05 原英雄、三籤、Cabinet、四欄篩選及原文案保留，金屬篩選框、金色日曆、低優先 Reset，無紀錄票根機插圖（不造假戰績或CTA），原頂和底像素差異0。
- 使用 event-workflow、game-ui-art、mobile-viewport，先視覺自檢原尺寸／390縮圖，修正初稿框角和按鍵字緣；非實際 H5/真機驗收，未改程式／正式素材或發布。等待使用者認可才拆元件。


## 交付紀錄｜2026-12-26 V1 元件
- 熊隊長已認可 V1，CMS art/gui-2026 [0b74c6b](https://github.com/mootech-asia/cms_system/commit/0b74c6b3ffafc3808530adef66f2bc1334beb8b6) 遠端55/55核對：40獨立 RGBA（38新含衍生＋2原聲音按鈕參考）、5原生透明圖、總覽、320/390與24/44px靜態檢查、提示詞、尺寸/九宮格/alpha/SHA256、設計系統與接入交接。
- 原稿同上 SRC069，components/ar088-v1/，接入 [AR088_COMPONENTS_HANDOFF.md](https://github.com/mootech-asia/cms_system/blob/0b74c6b3ffafc3808530adef66f2bc1334beb8b6/event/20261223_meow_palm/docs/AR088_COMPONENTS_HANDOFF.md)。保留紅漆、機台、招式、場景、準心及玩法。空狀態只在真空資料；保留篩選、日期原生控制、設定及音效鍵行為。未改程式／未部署／未實機驗收；Claude 待接入預覽，熊隊長確認再發布。
