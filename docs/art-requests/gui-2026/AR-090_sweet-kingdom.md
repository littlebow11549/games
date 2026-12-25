# AR-090 甜點王國：GUI 全局升級

- 狀態：**待製作，先交升級總覽板**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261202_sweet_kingdom/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261202_sweet_kingdom/docs/DESIGN_SYSTEM.md)

## 現況
![甜點王國現況總覽](refs/sweet-kingdom_board.webp)

單頁大圖在 [refs/sweet-kingdom/](refs/sweet-kingdom/)，共 3 頁：01 主頁、02 獎品揭曉、03 規則與紀錄。

## 不能動
- 糖果王國角色與卡包
- 粉紅、湖水藍、柔紫配色
- 撕包手勢

## 要改掉的問題
數字是總覽圖上的頁碼。

- 02 白色獎卡放在淺粉底上，邊界很淡
- 02 「皇家派對」和「糖霜星」卡面差不多，看不出稀有
- 02 收下鍵被切到畫面外
- 淺粉底配白字，對比不足

## 設計方向
甜點櫥窗：每張獎卡像一塊精緻甜點，越稀有裝飾越豐富。

## 第 1 步：升級總覽板
- `sweet-kingdom_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `sweet-kingdom_gui_01.png` 到 `sweet-kingdom_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 獎卡四級稀有度
- 十連揭曉的櫥窗底板
- 主要、次要鍵與箭頭，字色改深莓紅
- 規則與獎品的糖霜框
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。
