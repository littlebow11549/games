# AR-089 沙漠寶箱：GUI 全局升級

- 狀態：**V1 已認可，45 張獨立元件已交待檢查（CMS 8823e68）**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261118_blind_box/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261118_blind_box/docs/DESIGN_SYSTEM.md)

## 現況
![沙漠寶箱現況總覽](refs/desert-genie_board.webp)

單頁大圖在 [refs/desert-genie/](refs/desert-genie/)，共 3 頁：01 主頁、02 獎品揭曉、03 規則與紀錄。

## 不能動
- 神燈精靈、金色寶箱、綠松石鑲嵌
- 六箱環形與開蓋手勢
- 稀有度四色

## 要改掉的問題
數字是總覽圖上的頁碼。

- 02 十個獎品小、底色暗，稀有和普通分不出來
- 01 提示標籤壓在精靈和寶箱之間
- 02 獎品直接浮在黑底，沒有寶庫感

## 設計方向
沙漠寶庫：獎品擺在石台與絨布上，稀有獎有自己的光。

## 第 1 步：升級總覽板
- `desert-genie_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `desert-genie_gui_01.png` 到 `desert-genie_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 獎品底座四級稀有度
- 十連揭曉的寶庫底板
- 提示標籤
- 主要、次要鍵與左右箭頭
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` [292cc02](https://github.com/mootech-asia/cms_system/commit/292cc02a5a965dc00d72292610bb0c403ff4b13b)：三頁780×1688、三原生977×1610、總覽1500×1138、前後比較、設計調用及QA共10檔。遠端 head、檔名核對通過。
- 原正式 Logo、精靈、金箱/綠松石及控制保留；01 提示移至原日期牌的空間，還原原透明精靈腰帶/煙尾遮擋，正式字標、可見精靈上身、金箱與底部主操作逐像素差異0。原 BOX 01/10、六箱環形機制與數量不改。
- 02 原10項與原順序、2×50 Points、4×3 Free Spins、3×20 Coins、1×Try Again；官方SVG icon、common 金棕／rare 青綠及字標/光強分層、第一當次最高 Rare 放大；不虛構更高稀有度。原四色契約維持。03 Shop 與主鍵同660×198，原IMG017及購物車語意；三條原規則和 My Prizes 頂標，移除跑馬燈、不造假審核記錄。
- 先讀 event-workflow/game-ui-art/mobile-viewport，實際原圖/390縮圖自檢修正腰帶重影、提示牌、規則斷行。僅美術方向，不改程式、正式檔、玩法或發布，未實機；待認可拆元件。


## 交付紀錄｜2026-12-26 V1 元件
- 熊隊長已認可 V1，CMS art/gui-2026 [8823e68](https://github.com/mootech-asia/cms_system/commit/8823e68b49a49a4a464d8e6bbada0843f0e88b50) 遠端61/61核對：45獨立 RGBA、6原生、三張審稿與320/390及24/44px靜態自檢、尺寸/alpha/九宮格/SHA256、提示詞、設計系統、ASSETS及接入交接。原稿同上 components/ar089-v1/。
- [Claude 接入交接](https://github.com/mootech-asia/cms_system/blob/8823e68b49a49a4a464d8e6bbada0843f0e88b50/event/20261118_blind_box/docs/AR089_COMPONENTS_HANDOFF.md)：四級底座、caption、Screen light，retry不具稀有度/不發光；寶庫10格及2封閉純裝飾拱門，原獎品SVG與順序、箱/精靈/手勢/獎率/主鍵IMG017比例不變。僅美術原稿，未改程式／未發布／未實機驗收。
