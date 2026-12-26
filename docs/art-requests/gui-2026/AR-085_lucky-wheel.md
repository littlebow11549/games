# AR-085 幸運轉盤：GUI 全局升級

- 狀態：**V5 完整33元件狀態已交，待 Claude 接入新版預覽及使用者驗收；正式版不動**
- 主責：④ 美術（Kevin／Codex）；審查：總監；接入：Claude
- 付費：無
- 交付位置：`cms_system：event/20261111_lucky_wheel/assets/source/gui_v2/`
- 先讀：[AR-091 共通規則](README.md)、[這款的設計規格](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_lucky_wheel/docs/DESIGN_SYSTEM.md)

## 現況
![幸運轉盤現況總覽](refs/lucky-wheel_board.webp)

單頁大圖在 [refs/lucky-wheel/](refs/lucky-wheel/)，共 3 頁：01 主頁、02 結果、03 規則與紀錄。

## 不能動
- 百老匯紅幕、金色燈泡轉盤
- 兔比造型與站位
- 轉盤六格的內容與角度

## 要改掉的問題
數字是總覽圖上的頁碼。

- 01 商店鍵比 SPIN 還大，主角被搶走
- 01 三顆小鍵外形不同，快速開啟時看不太出來
- 02 中獎視窗只有平面禮物圖，沒有舞台感
- 轉盤上的獎品字斜著、很小
- 03 規則與獎品太空

## 設計方向
百老匯首演夜：轉盤是舞台主角，中獎像謝幕。

## 第 1 步：升級總覽板
- `lucky-wheel_gui_board_v1.png`：把上面 3 頁全部重畫，**頁碼、順序、排列和現況一樣**，方便並排比較。
- 單頁 `lucky-wheel_gui_01.png` 到 `lucky-wheel_gui_03.png`，直式 780 × 1688。
- 圖上可以放示意文字，內容照現況，不要自己加功能或文案。

## 第 2 步：可接入的元件（總覽板通過後才做）
- 自動、快速、跳過三鍵的一般、開啟、停用
- 商店鍵與自動／快速／略過整排同寬、54 CSS px 高；視覺降階，不縮窄。Fast 沿用已核准 IMG039/040 輪廓與材質，依 12/26 指示 OFF 深橘、ON 亮橘（V3）。
- 中獎舞台框：普通、大獎、再一次
- 六種獎品的立體圖示
- 規則與獎品的節目單框
- 頁面用到的共通元件：主要鍵、次要鍵、視窗底板、關閉鍵

元件上**不放文字和數字**，規格照共通規則第 4 節。


## 交付紀錄｜2026-12-26
- CMS `art/gui-2026` 提交 [78473ee](https://github.com/mootech-asia/cms_system/commit/78473ee2c9d4c56aae01198147a916f1c9237145)：三張780×1688、總覽1500×1138、3張原生、前後對照、設計調用及QA共10檔。
- 需求六種獎品，實際來源/config另有Try Again，保持共7等角扇區（每51.4286°）、原獎品/icon、原金燈圈、主SPIN中心及官方兔比站位。字水平分行、SPIN集中視覺、Auto/Fast/Skip同尺寸、Fast ON/OFF字與色、商店鍵縮小；領獎舞台沿百老匯首演風，規則節目單不新增文案。原Logo與舞台三處驗證雜湊相同、原SVG與poster沿用。
- 使用 event-workflow、game-ui-art、mobile-viewport 及鎖定原素材。原生03錯誤轉盤/角色不採用。未改程式、正式檔、遊戲規則或發布，使用者認可才拆透明元件。

## V2 補正｜2026-12-26
- [CMS 12d213e](https://github.com/mootech-asia/cms_system/commit/12d213e00810cebf30eda29430e411b633937c2b)：三頁 `_v2.png`、總覽 `lucky-wheel_gui_board_v2.png`、前後比較 `AR085_before_after_v2.png`、`AR085_v2_README.md`。V1 保留。
- 依 12/25 已核准契約，Shop 與上排整體同寬（718 px），高 108 px（390 px 預覽為 54 CSS px）；降低視覺亮度而不縮小。Fast 直接沿用 IMG039/040 的開關素材，Shop 沿用 IMG002，圓頭不變形。
- 元件仍待認可。後續接入 QA 另驗日語啟動路由，不修改現行程式。

## V3 使用者指定橘色｜2026-12-26
- 使用者 08:46「fast改成橘色」、08:47「其他都ok」。其餘設計方向認可，僅 Fast 改色。CMS [4934152](https://github.com/mootech-asia/cms_system/commit/4934152c527b18b002489f7891b970b3313d01fa) 新增 8 檔，V1/V2 保留。總覽 `lucky-wheel_gui_board_v3.png`；兩張無字真透明原圖 `lucky-wheel_fast_off_orange_v3.png`、`lucky-wheel_fast_on_orange_v3.png`（160×110）。
- OFF 深橘、ON 亮橘，兩態輪廓、透明度、同寬 Shop、尺寸均不變。V2↔V3 僅 01/03 Fast 內框像素變化，02 零差異，透明度差異 0。未接入或發布。後續拆元件按 V3；實裝仍依使用者確認流程。

## 接入 QA 補充（2026-12-26）
共用 `event/shared/strings.js`、`hub-prizes.js` 已涵蓋轉盤日語控制、結果與遊戲中心獎品/規則，並非缺少整套日語翻譯。待接入許可再先直接測兩款 `from=game-center` 的 ja 模式；若通過，再評估 Game Center `stage.js` 對這兩款的針對性 ja 路由，勿將所有外部活動一併更改。CMS 獎池與遊戲中心獎池／記錄不同，不可把總覽示意值帶入正式設定。
Fast V3 除兩張橘色圖外，需從既有 `aria-pressed` toggle 取得狀態並呈現可本地化的可見 ON/OFF cue；現行只顯示單一 Fast 字串。保持同一可聚焦鍵、原鍵尺寸與切換邏輯，檢查 320px fit、44px以上熱區及各語文字，不僅靠顏色。
本項僅補交接規格，未修改程式、未發布。


## 第2步交件｜2026-12-26
- CMS `art/gui-2026` [d9bed28](https://github.com/mootech-asia/cms_system/commit/d9bed2838a9bc0e2d53623ec60759183a9f36d7b)；[components](https://github.com/mootech-asia/cms_system/tree/d9bed2838a9bc0e2d53623ec60759183a9f36d7b/event/20261111_lucky_wheel/assets/source/gui_v2/components)。25 張無字透明 PNG：9 個三鍵狀態、Shop、主／次／關閉、3種結果舞台、7 原獎品/再試圖、節目單框、題牌（共用視窗用同框）。4 原生 GPT 美術、總覽、manifest、對比與320/390五語離線測試資料，更新該活動 DS01 的 V2 候選附錄。遠端提交/路徑驗證。所有透明 PNG 8px邊界0非零像素；按鈕中心抽樣9狀態最低5.09:1，320/390離線控制兩尺寸五語10/10通過（非正式實機）。Fast V3 直接採原160×110素材九切延展中央，未冒稱重新高解析生成；其餘紅金母檔及原SVG直接復用。
- Claude 接入預覽前讀 CMS README/manifest/DS附錄，完整保留獎項與原玩法、盤面、Logo、兔比。Shop 同整排寬且高54 CSS px；Fast 依 aria-pressed 本地化可見 ON/OFF；兩款轉盤 ja 直測後才評估 hub 路由。未改正式程式、不發布，待使用者驗收。

## 2026-12-26 V4 七圖示修正
熊隊長要求現金、免費轉動、儲值加碼、積分、金幣、神秘禮物、再試一次都重新設計。CMS [df3cf11](https://github.com/mootech-asia/cms_system/commit/df3cf1139204fb82b114951860a570c6401cf5e3)，七真透明 PNG 192×192、外8px全透明、原生GPT圖、對照板與 QA；保留 V3 與共用 SVG。使用者「趕快套入遊戲」，授權獨立預覽接入，不改獎池、機率、價格、玩法、正式版；預覽待實測。

## 2026-12-26 V4 實際遊戲預覽
[CMS b5247f8](https://github.com/mootech-asia/cms_system/commit/b5247f812e16c1313c496f8d02c048469c6c996c)（`preview/ar085-gui-v4`）；`?gui=ar085-v4` 開啟，預覽資料獨立，正式 main 不變。32檔、25版控素材、七新icon僅取代Lucky CMS icon對應，遊戲中心 Porter 獎池配圖保留。實際 Chrome 7/7，320/390/1440、英韓泰和繁中/日文Hub直開，控制54px，Shop同寬，Fast toggled aria-pressed 與 ON/OFF，無橫向溢出、無JS錯；未進行實際抽獎或實體手機。等使用者確認獨立公開預覽部署，不變更正式版。

## 2026-12-26 11:00 設計修正與預覽部署核准
使用者對 V4 評語「你的設計要乾淨整潔一點。現在的好看是好看。就是很土」。V5 改為簡潔的柔光3D：七種原語意/色彩、清晰外形、統一大小與光源，去掉放射紋、繁複金邊、浮雕飾件、過量高光，不以堆裝飾代替精緻感。保留V4歷史稿及路由。使用者同意兩款（AR085與AR090）一起部署到獨立 Netlify 免費預覽，約15免費部署點一次，不變動原正式站；V5更新完成後再部署。

## 2026-12-26 V5 簡潔質感交件
CMS美術分支 [f6c8de1](https://github.com/mootech-asia/cms_system/commit/f6c8de1a83b39f7de7ffe9540c9636fba5a9a97c)（11個新增檔；7張192×192真透明、1536×1024原生圖、24/48/192 QA圖與表、README），保留 V4。獨立預覽分支 [c0e23ee](https://github.com/mootech-asia/cms_system/commit/c0e23ee41ff3417e2286caa3f59b53c0420d3e9c)，新增 IMG211–217 版本化 runtime 七張，`?gui=ar085-v5` 開啟、原 V4 路由仍可用。390繁中/320英文實際合併包 Chrome 自檢通過，7/7 PNG載入、Fast切換、54px熱區、無橫向溢出、無JS錯；無實際抽獎或交易。兩款已上傳同一個 Netlify 獨立預覽，部署中，等公網驗證後才提供正式預覽網址；Git main不動。

## 獨立公網預覽 2026-12-26 11:09
[幸運轉盤 V5（繁中）](https://shiny-dodol-5fec87.netlify.app/event/20261111_lucky_wheel/?gui=ar085-v5&lang=zh-Hant)；Netlify Drop 一次合併部署兩款，獨立專案 shiny-dodol-5fec87，已發布。公網實際開頁，7/7 V5圖載入，繁中正常，Fast開關可切換，沒有實際抽獎/交易。正式 main 和原站不變，使用者驗收後再交正式接入。

## 2026-12-26 完整元件收尾
CMS art/gui-2026 [ac231a4](https://github.com/mootech-asia/cms_system/commit/ac231a47305c0dcfd7019d4734a64eb55443b1f7)，兩款合計遠端 52/52 檔驗證。Lucky 保留原25元件（七圖示採核准V5），新增主、次、Shop、關閉按下/停用8張，合計33使用槽。狀態同尺寸／逐像素alpha及8px安全邊皆通過；原預覽已驗，本批尚未接入。 [交接](https://github.com/mootech-asia/cms_system/blob/ac231a47305c0dcfd7019d4734a64eb55443b1f7/event/20261111_lucky_wheel/docs/AR085_V5_FINAL_HANDOFF.md)。不改正式程式、機率或玩法，零扣點。
