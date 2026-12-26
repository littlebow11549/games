# AR-083 聖誕星願：GUI 全局升級

- 狀態：**V1 三頁方向已認可；48 張獨立 GUI 元件已交付待檢查**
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


## 交付紀錄｜2026-12-26
- CMS 候選美術工作分支 `art/gui-2026`，提交 [566b918](https://github.com/mootech-asia/cms_system/commit/566b918bb90150f79bad9cfd2812139eb3cc94ac)，指定目錄三張780×1688、總覽1500×1138、3張生圖原生、前後對照、設計調用及QA，共10檔。
- 保留原舞台、英文字標、女孩及12顆禮物位置；保護區（角色、字標）四項逐像素一致。DRAW 主鍵突出、其他三鍵次要、結果左木牌及兩繩放大、原獎品示例保留，禮物數字放大、規則融入綠絨紙卷。移除語言、日期與跑馬燈，不改玩法。原生03中生成的不同場景/角色不採用，僅保留紙卷與規則。
- 先等使用者認可才做無字元件及 Claude 接入；未改程式、正式圖檔或公開發布。
## 2026-12-26｜獨立 GUI 元件 v1 交付
- 熊隊長已認可 V1 三頁方向。CMS art/gui-2026 提交 [60958a5](https://github.com/mootech-asia/cms_system/commit/60958a5a5aad32beb4678f4ff117a3f94f14c28e)，遠端 61 檔驗證通過。
- 48 張無文字／真透明 PNG（主抽、Auto/Shop 次鍵與 Skip、Collect 三態、普通/大獎吊牌與繩、剩餘次數牌、數字牌、規則/紀錄紙卷框、7 款獎品、共通控制），5 張母圖，獨立尺寸及九切、總覽、320/390 靜態尺寸 QA、提示詞及 README。邊緣≥10px、按鈕三態 alpha 相同，圖示 24px 縮小可辨。未實機、未接入、未發布。
- 位置 event/20261204_christmas_star/assets/source/gui_v2/components/ar083-v1/；CMS 事件設計系統及交接已更新（event/20261204_christmas_star/docs/AR083_COMPONENTS_HANDOFF.md）。保留原聖誕樹、角色、12 顆禮物位置、字標與抽獎規則。待 Claude 接預覽，以測試資料驗收，熊隊長確認後才上正式版。
