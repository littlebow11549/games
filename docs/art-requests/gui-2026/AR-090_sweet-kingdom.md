# AR-090 甜點王國：GUI 全局升級

- 狀態：**V2 完整25元件與3張原生母稿已交，待 Claude 接入新版預覽及使用者驗收；正式版不動**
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
- 主要動作 Open 10 packs、Collect、Shop 字色改白（2026-12-26 使用者指示）；次要鍵與箭頭維持原核准設計
- 規則與獎品的糖霜框
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 2026-12-26 交付紀錄（第1步）
- CMS `art/gui-2026` [80b7859](https://github.com/mootech-asia/cms_system/commit/80b785943eb378899e893b6ce20cb56bab5c56fd)；遠端驗證 9 檔：3張780×1688、總覽、前後比較、GPT 原生 2 張1024×1536、README、設計調用紀錄。 [歸檔](https://github.com/mootech-asia/cms_system/tree/80b785943eb378899e893b6ce20cb56bab5c56fd/event/20261202_sweet_kingdom/assets/source/gui_v2)。
- 原角色/卡包/Logo 與三色 foil 保留，01 鎖定 y108–328主標、y457–1481卡包/控制零像素差異。02 10張獎卡順序原樣（糖果皇冠3、糖果星星5、彩虹騎士1、皇家派對1）；三階具造型、色、字與星數差異、Collect完整。03 糖霜框、規則原文、紀錄狀態保留。主動作、Shop與Collect同660×198圖盒、深莓紅字。沒有新增最高級假獎品。
- 使用者確認方向後才拆出無字透明元件與四級稀有框、更新設計系統；Claude 再接入及實機驗收，現階段未修改程式、正式圖、玩法或上線。

## 2026-12-26 V2 修正
使用者退回粉紅編號膠囊，指定圖2白字，其他通過。CMS [df3cf11](https://github.com/mootech-asia/cms_system/commit/df3cf1139204fb82b114951860a570c6401cf5e3)，3張候選頁、總覽、近照及 QA；金框糖霜圓章提供無字真透明192px版及原生版，白字由程式排。指定矩形外零像素差。使用者「趕快套入遊戲」，只接入隔離預覽，不動獎品、玩法、正式版；待實測。

## 2026-12-26 V2 實際遊戲預覽
[CMS b62c773](https://github.com/mootech-asia/cms_system/commit/b62c7733beae1d9fd3388e1f302c89535fa7dd3a)（`preview/ar090-sweet-gui-v2`）；12檔、三種候選框、原正式最高級框保留。390×844與320×693實際 Chrome，白色 Open 10 / Collect / Shop、三數字金框，10張模擬結果與Collect完整可見（320 y608.6–680.6）。沒有JS錯誤，正式 main、玩法與獎池未改；沒有真正交易/實體手機測試。待使用者確認獨立公開預覽部署。

## 獨立公網預覽 2026-12-26 11:09
[甜點王國 V2（English）](https://shiny-dodol-5fec87.netlify.app/event/20261202_sweet_kingdom/?lang=en)；與 Lucky V5 同一 Netlify Drop 部署，公網已驗原遊戲畫面、規則3個 CSS 金框徽章、主 CTA 及 Shop 白字。原 CMS 目前 EN/KO/TH，直接 zh-Hant 會按原規則回到英文；不宣稱完成繁中新增翻譯。320/390 十連 mock 實測見 b62c773 QA；不提供真實交易、正式 main 原樣，等待使用者驗收。

## 2026-12-26 完整元件收尾
CMS art/gui-2026 [ac231a4](https://github.com/mootech-asia/cms_system/commit/ac231a47305c0dcfd7019d4734a64eb55443b1f7)，兩款合計遠端52/52檔驗證。甜點王國 25 PNG（24 RGBA與1 RGB櫥窗背景）、3新1024×1536母稿。四級600×900獎卡框（最高級沿用原官方，正式鎖規不變）、原主次鍵／箭頭／utility 三態、糖霜框、規則圓章、原糖果圖，白字與原中心暗化保留。靜態尺寸/alpha/對比採樣檢驗通過；原 V2 預覽已驗，本批尚未接入。 [交接](https://github.com/mootech-asia/cms_system/blob/ac231a47305c0dcfd7019d4734a64eb55443b1f7/event/20261202_sweet_kingdom/docs/AR090_COMPONENTS_HANDOFF.md)。無付費、無改程式、無正式發布。
