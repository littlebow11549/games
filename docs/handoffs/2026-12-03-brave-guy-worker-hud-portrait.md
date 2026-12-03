# 勇氣超人｜上班族戰鬥 HUD 頭像交接
日期：2026-12-03。依使用者在 4-1 截圖的回饋，左上上班族常態與受擊頭像調成同一套漫畫畫法。此版接替原交接中「只換常態、保留舊受擊圖」的指示。**只有左上上班族（非勇氣超人變身）這一對。所有接入、調整與 H5 驗收均交給 Claude。**

## 檔案
- 常態來源：`02_brave_guy/assets/source/pic/ui/brave_guy_ui39_上班族戰鬥頭像.png`（既有，不覆蓋）。
- 常態遊戲用：`02_brave_guy/assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像.webp`（既有，不覆蓋）。
- 受擊來源：`02_brave_guy/assets/source/pic/ui/brave_guy_ui39_上班族戰鬥頭像_受擊.png`（新增）。
- 受擊遊戲用：`02_brave_guy/assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像_受擊.webp`（新增）。
- 均為 887 × 887 RGBA 透明底；本次新增受擊 PNG 與無損 WebP 解碼後逐通道相同。

## 素材自檢
以原學生頭像的線條、賽璐璐陰影與頭肩比例為畫風參考，保留上班族橘棕亂髮、白襯衫、鬆深藍領帶。兩張出自同一組原生繪圖，維持頭肩尺度、下巴與髮際輪廓；受擊只改眉眼與咬牙，不加新外框。清除透明區的游離像素後，兩圖 alpha > 100 的輪廓交並比約 99.87%。在 58 px 圓位、原綠金邊框、`112%`／`center 30%` 對照靜態自檢，五官位置一致，痛感表情仍讀得到；未接入或測試 H5，未改正式版。學生、變身、其他角色的素材均未變動。

## 後續交由 Claude
1. 上班族常態：只調整 `02_brave_guy/css/hud-art.css` 內的 `.game-art .portrait.worker:not(.brave)`，讓 `background-image` 指向 `../assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像.webp`；建議起點 `background-size:112%; background-position:center 30%; background-repeat:no-repeat;`。圓框、背景色留原樣。
2. 上班族受擊：只調整 `02_brave_guy/css/hurt-feedback.css` 內的 `.game-art #portrait.worker:not(.brave)::before`，讓 `background-image` 指向 `../assets/runtime/lossless/pic/ui/brave_guy_ui39_上班族戰鬥頭像_受擊.webp`，在這條上班族專屬規則內才加 `inset:0; background-size:112%; background-position:center 30%; background-repeat:no-repeat;` 作為起點。受擊層用與常態相同 58 px 圓位對齊；不要改通用 `::before` 或綠金 `::after`。
3. 沿用既有 `#portrait.hurt::before` 的顯示規則、火紅外發光，以及傷害大於 0 時加入 `.hurt`、700 ms 後移除的原計時；不要改 JS、計時、擊中閃光或其他角色樣式。如需微調臉部尺度／裁切，請常態與受擊一起用同一對定位數值。
4. 用 4-1 的 H5 檢查上班族常態→受擊→常態，連續受擊和變身不錯圖；確認 1-4 學生、變身、其他角色與原框未變後，再交使用者驗收。本次只歸檔素材和交接，不改程式碼，也不上線。

## Claude 接入結果（2026-12-03）
- 已實作：常態 `hud-art.css`（ui39，112%／center 30%）、受擊 `hurt-feedback.css` 上班族專屬 `::before`（ui39_受擊，inset 0，同一組 112%／center 30%）；`play.html` 版本鍵 `hud-art 20261203workerhud`、`hurt-feedback 20261203workerhurt`。JS、計時、通用 `::before`、綠金框未改。
- 已驗證（Playwright 390 寬 H5，4-1）：常態→受擊→常態截圖，臉位一致、未裁切；受擊層計算樣式：上班族＝ui39_受擊、變身＝charactor04 勇氣超人、學生＝charactor01，皆照舊。console 無錯。
- 預覽已在對話展示；狀態：待使用者驗收。未驗證：實機手機、實戰連續受擊（以手動切 `.hurt` 模擬）。
