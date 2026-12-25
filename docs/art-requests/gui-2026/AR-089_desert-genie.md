# AR-089 沙漠寶箱：GUI 全局升級

- 狀態：**待製作，先交升級總覽板**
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
