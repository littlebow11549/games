# AR-086 生存轉盤：GUI 全局升級

- 狀態：**待製作，先交升級總覽板**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261111_survival_spin/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_survival_spin/docs/DESIGN_SYSTEM.md)

## 現況
![生存轉盤現況總覽](refs/survival-spin_board.webp)

單頁大圖在 [refs/survival-spin/](refs/survival-spin/)，共 3 頁：01 主頁、02 結果、03 規則與紀錄。

## 不能動
- 桃紅配墨綠、粗黑輪廓
- 轉盤六格的內容與角度
- 粉綠樓梯迷宮
- 現有守衛角色不延伸到任何新圖。

## 要改掉的問題
數字是總覽圖上的頁碼。

- 版面和幸運轉盤一樣，只換顏色
- 02 「再一次」和中獎視窗長得一樣
- 01 商店鍵比 SPIN 大
- 03 規則區只剩米色紙，闖關感消失

## 設計方向
原創闖關遊戲秀：票根、樓層、關卡門。要能和幸運轉盤一眼分開。不能出現任何影集的面罩、號碼衣或場景。

## 第 1 步：升級總覽板
- `survival-spin_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `survival-spin_gui_01.png` 到 `survival-spin_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 票根造型視窗：過關、再一次、大獎三款
- 樓層進度標示
- 三顆控制鍵的三種狀態
- 商店鍵縮小版
- 規則、獎品的闖關卡
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。
