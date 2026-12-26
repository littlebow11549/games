# AR-086 生存轉盤：GUI 全局升級

- 狀態：**V1 三頁已認可；54 張獨立 GUI 元件已交付待檢查**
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
- 商店鍵與上方自動／快速／略過整排同寬、54 CSS px 高，視覺降階而非縮小；Fast 沿用 IMG037／038。
- 規則、獎品的闖關卡
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` 提交 [3d57fe9](https://github.com/mootech-asia/cms_system/commit/3d57fe9cb09d799fefd0ccdcc7f4f122f1d20b20)：三張 780×1688、總覽 1500×1138、三張原生、前後對照、02 同頁中獎／再一次狀態對照、設計調用、QA／交接，共 11 檔，遠端 head 與檔案清單核對通過。
- 原官方樓梯場景、字標、盤框、獎品 SVG 與中心／指針保留；實際 config 為六獎＋Try Again 共 7 等角扇區、每 51.428571°，原順序及名稱維持。守衛不延伸到任何候選稿。Floor 1 為現有 Game Center 樓層 slot 示意，無新增功能。票根式次數／樓層、墨綠重試關卡門與較矮亮桃紅中獎票根；規則及紀錄採原文。Shop 718×108（390 寬等比為 54 CSS px），整排同寬、降低亮度不縮窄，Fast OFF/ON 用既有核准 IMG037/038，圓頭不變形。
- 採用 event-workflow、game-ui-art、mobile-viewport 與原 DS-01。已按單頁實際 780×1688、縮圖 390×844 視覺自檢；修正按鈕接縫、獎品字／圖重疊、原生假道具殘影。尚未接入、未驗真機、未改正式檔及程式、未發布。下一步等使用者認可才拆元件。

## 接入 QA 補充（2026-12-26）
共用 `event/shared/strings.js`、`hub-prizes.js` 已涵蓋轉盤日語控制、結果與遊戲中心獎品/規則，並非缺少整套日語翻譯。待接入許可再先直接測兩款 `from=game-center` 的 ja 模式；若通過，再評估 Game Center `stage.js` 對這兩款的針對性 ja 路由，勿將所有外部活動一併更改。CMS 獎池與遊戲中心獎池／記錄不同，不可把總覽示意值帶入正式設定。
本項僅補交接規格，未修改程式、未發布。
## 2026-12-26｜獨立 GUI 元件 v1 交付
- 熊隊長認可 V1 三頁；CMS art/gui-2026 提交 [74b9385](https://github.com/mootech-asia/cms_system/commit/74b93854462e0a498bc0ea89618759516a240d6a)，遠端 68 檔驗證通過。
- 54 透明無文字 PNG：三款結果票根/共用、樓層/次數牌、主要/次要/Auto/Skip/Shop/Collect 三態，Fast 原 IMG037/038 九切衍生，規則/紀錄卡及控制圖示；5 原生母圖、總覽、320/390 控制比例、三款結果 QA、提示詞、尺寸九切、交接。邊距≥10px、三態 alpha 一樣。Fast 沿原認可兩圖，未重畫；Auto/Fast/Skip 三等寬，Shop 與整排同寬，高54 CSS px。靜態示意未實機。
- 原稿在 event/20261111_survival_spin/assets/source/gui_v2/components/ar086-v1/。保留七扇區（360/7）、盤框/指針/中心、粉綠舞台、字標、原角色與原獎池。不改程式、不發布。守衛 3D 另按 AR-100 已交近遠與十段動作，最新 manifest 為準，禁止重生成/扣點。Claude 讀 [AR086_COMPONENTS_HANDOFF.md](https://github.com/mootech-asia/cms_system/blob/74b93854462e0a498bc0ea89618759516a240d6a/event/20261111_survival_spin/docs/AR086_COMPONENTS_HANDOFF.md) 接入預覽，以測試資料檢查，熊隊長認可後才正式更新。
