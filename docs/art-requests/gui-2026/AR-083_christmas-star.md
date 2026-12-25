# AR-083 聖誕星願：GUI 全局升級

- 狀態：**待製作，先交升級總覽板**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261204_christmas_star/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261204_christmas_star/docs/DESIGN_SYSTEM.md)

## 現況
![聖誕星願現況總覽](refs/christmas-star_board.webp)

單頁大圖在 [refs/christmas-star/](refs/christmas-star/)，共 3 頁：01 主頁、02 結果、03 規則與紀錄。

## 不能動
- 聖誕樹、女孩、禮物數量與位置
- 木質吊牌從舞台左側垂下，不改成全螢幕視窗
- 紅絲絨、翡翠綠、金線

## 要改掉的問題
數字是總覽圖上的頁碼。

- 01 四顆按鈕長得一樣大，抽一次不夠突出
- 02 中獎吊牌很小，獎品圖只有指甲大
- 禮物號碼太小
- 03 規則與獎品是素米色紙，舞台感斷掉

## 設計方向
劇院裡的聖誕夜：按鈕像絲絨禮盒，獎品像從樹上摘下來。

## 第 1 步：升級總覽板
- `christmas-star_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `christmas-star_gui_01.png` 到 `christmas-star_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 主要抽獎鍵與三顆次要鍵
- 放大版木吊牌，普通與大獎兩款
- 剩餘次數牌
- 規則、獎品紙卷框
- 獎品圖示一套
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。
