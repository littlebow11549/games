# AR-087 狗狗波特的驚喜：GUI 全局升級

- 狀態：**待製作，先交升級總覽板**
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
