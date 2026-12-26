# AR-084 魔幻卡包：GUI 全局升級

- 狀態：**V1 三頁方向已認可；48 張獨立 GUI 元件已交付待檢查**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261118_card_pack/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261118_card_pack/docs/DESIGN_SYSTEM.md)

## 現況
![魔幻卡包現況總覽](refs/card-pack_board.webp)

單頁大圖在 [refs/card-pack/](refs/card-pack/)，共 3 頁：01 主頁、02 獎品揭曉、03 規則與紀錄。

## 不能動
- 六包環形展示與撕包手勢
- 兔比造型、字標
- 稀有度四色：銀、藍、紫、金

## 要改掉的問題
數字是總覽圖上的頁碼。

- 01 「點選卡包」提示蓋住中間卡包的兔比
- 02 十張獎卡縮得太小，普通與稀有差別只有細框
- 02 收下鍵被切到畫面外
- 03 黑色規則框和上面的星雲像兩個網站

## 設計方向
星盤魔術秀：開包是一場表演，稀有卡一出現就看得出來。

## 第 1 步：升級總覽板
- `card-pack_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `card-pack_gui_01.png` 到 `card-pack_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 獎卡正面四級稀有度與背面
- 十連揭曉版面：最好的一張放大，其餘排在下方
- 提示標籤，放在卡包下緣
- 主要鍵、次要鍵、左右箭頭
- 規則與獎品的星圖冊頁
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` 提交 [31594ac](https://github.com/mootech-asia/cms_system/commit/31594ac778ffe8a002e854db6bf5ae2e14ca7db1)：三張780×1688、總覽1500×1138、3張原生、前後對照、設計調用及QA，共10檔。
- Homepage 保留原字標、原環形展示、左右卡包/箭頭和原兔比貼圖，4個保護區逐像素一致，中心提示移到卡包下緣。十連現有10項全保留：5×50 Points、2×3 Free Spins、1×20 Coins、2×Try Again；最高一張RARE放大，其餘9張排列，銀/藍框、原獎品SVG與星數保留，無新增紫金獎品，Collect完整。規則用星圖冊面，移除語言、日期、跑馬燈。
- 使用 event-workflow、game-ui-art、mobile-viewport 及鎖定原素材；原生02多出的角色/Logo未採用。未改正式素材、程式、玩法，等使用者認可才拆元件並交Claude接入。
## 2026-12-26｜獨立 GUI 元件 v1 交付
- 熊隊長認可 V1 三頁；CMS art/gui-2026 提交 [9483563](https://github.com/mootech-asia/cms_system/commit/94835634a8a4bc62653a09976a0048247e391b15)，遠端 64 檔驗證通過（61素材/QA/原稿＋設計系統與兩款交接）。
- 48 張無字/真透明 PNG，包含600×900 四階卡框與正面、底圖、卡背、十連舞台邊框、提示／次數牌、主要/次要三態、紙卷及控制圖示；5 張母圖、總覽、320/390十連靜態與24/44縮小QA、提示詞、尺寸九切及1+9版型文件。保留現有獎品圖、10個原結果（5積分、2免費、1金幣、2再試）、稀有度、卡包、兔比造型與玩法。不改程式、不部署。
- 位置 event/20261118_card_pack/assets/source/gui_v2/components/ar084-v1/；需讀該目錄 README 和 CMS 事件設計系統。熊隊長要求已完成兔比與聖誕妹模型一併接入，合併交接 [AR084_COMPONENTS_HANDOFF.md](https://github.com/mootech-asia/cms_system/blob/94835634a8a4bc62653a09976a0048247e391b15/event/20261118_card_pack/docs/AR084_COMPONENTS_HANDOFF.md)。模型以原製作對話的最新認可交付與 manifest 為準，不重扣點、不以舊代表樣代替；Claude 先預覽、Chrome 測試資料與動作實機截圖，使用者確認後才替換正式版。
