# 勇氣超人：危機襲來及空道具格修正

熊隊長指定原「心魔來襲」改為「危機襲來」，空道具格改道具 icon，不要禮物盒。版本 `20261228uifix1`。

- 3 語獨立字效：`brave_guy_danger_incoming_{zh,en,ja}_v2` 768×341 真透明 PNG 原稿及 WebP；繁中危機襲來、英文 DANGER INCOMING、日文危機襲来。保持黑墨外框、紅橘金色漫畫字效，既有系統字效圖集不覆蓋。Boss 過場標籤與真正戰鬥登場提示採同一意思。
- AR-116 I04 V2：192×192 透明灰青道具袋，原稿 PNG/SVG；空袋時可看到新圖、有道具時仍顯示對應既有道具，說明卡及其他按鍵原樣。舊版回退 SVG 同步用道具袋。
- [原稿總覽](brave-ui-correction-20261228/ui-correction-overview.jpg)，[尺寸及 SHA256](brave-ui-correction-20261228/dimensions.json)，[Chrome QA](brave-ui-correction-20261228/report.json)。390×844 Chrome 評測：1-2 真實空格、點擊提示、Boss 過場與登場圖，三語新字效均成功解碼，0 JS/HTTP 錯誤；未測實體手機。
- 只改 UI 與文字；未改造型、場景、玩法或數值，0 外部點數。
