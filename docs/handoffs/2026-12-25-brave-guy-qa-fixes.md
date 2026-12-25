# 勇氣超人 QA 34 項修正交接（2026-12-25）

分支 `work/brave-qa`，未推送。技能查詢：遊戲介面／HUD 參考 game-ui-art 的 mobile-viewport；本單是修正，沒有新美術。

## 改了什麼
- 開場鏡頭、敵人尋路死角：`js/main.js`、`js/stage-art/story-maze-engine.js`、`js/speech-layout.js`
- 平衡：大招集氣、久戰加壓 −25%、地獄魔王血 ×1.5／傷害 ×1.3、連擊救援每關上限、3-3 回血 6% 與怪量：`js/main.js`、`js/story.js`
- 重玩確認並保留已解鎖關卡（存檔新增 `unlocked`、`tips`，舊存檔可讀）：`js/journey-restart.js`、`js/main.js`
- 第一次遊玩的分段提示：`js/coach.js`
- 計時紀錄把失敗與重打算進總時間：`js/run-records.js`。總時間榜改用新鍵 `braveguy.records.v3.total.*`，舊總榜不再顯示；單關榜不變。
- 選單、結算、暫停、選關版面：`css/menu-layout.css`、`css/overlay-art.css`、`css/controls-layout.css`
- 日文校稿與三語用語：`js/lang_ja.js`、`js/lang_en.js`
- 遊戲中心連結參數 `?from=game-center&lang=`、返回鍵：`js/i18n.js`、`js/opening.js`、`play.html`
- 清單外：`js/royal-arsenal.js` 補一行，避免主角被惡夢超人大招打倒的瞬間丟出錯誤。
- 模組版本鍵統一為 `20261225qa`。

## 驗證
- `node --test 02_brave_guy/tools/*.test.mjs`：271 項中 269 通過；`boss-transformation-crop` 與 progression 的 late stages 兩項在修改前就失敗。
- 手機 360×640、390×844、橫式 740×360／844×390、桌機 1440×900 以模擬瀏覽器操作並看過截圖。
- 平衡以機器人模擬；閃避率設 50%。3-3 普通 16 場全過（修改前 14 場過 5 場），高於 60～80% 的目標。想拉回目標，把 `js/main.js` 的 `e.maxHp * 0.06` 改成 `0.085`，同設定測到 16 場過 13 場。

## 未驗證
- 實體手機、真人手感、Safari 與 iOS。
- 日文未經母語者審閱。
- 遊戲中心正式頁尚未帶 `from`／`lang` 參數，只用模擬頁測過。
