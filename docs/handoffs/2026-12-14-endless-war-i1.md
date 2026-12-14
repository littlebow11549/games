# 《無盡之戰》正式版交接｜I1

2026 年 12 月 14 日　·　遊戲版本 `20261214i1`　·　GitHub Pages 已發布

[遊戲正式站](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&v=20261214i1)　·　[程式快照](https://github.com/littlebow11549/games/tree/b3354e59d944d1550d30d104f60414d3469dea11/03_endless_war)　·　[本次差異](https://github.com/littlebow11549/games/commit/b3354e59d944d1550d30d104f60414d3469dea11)　·　[發布紀錄](https://github.com/littlebow11549/games/actions/runs/49297523526)

## 下一位接手者先看

**只讓首頁「開始遊戲」和確認視窗裡的一對操作鍵使用新版金黃斜切樣式。** 玩家已撤回「全部按鈕統一」的要求。H8 全介面金黃版已被 I1 取代。上方音樂、設定、返回、倍速、略過、暫停和關閉鍵都已恢復原樣。不要再用全域按鈕選擇器套新樣式。

- 首頁使用金黃短底板、黑色粗斜字、英文小標、右側雙箭頭。中文字標向左微調 6 CSS px，原有觸控寬度保留。日文「ゲーム開始」使用 900 字重。粉色參考圖只借用造型。
- 確認與取消代表操作意義，沿用原本地化文字。評測入口顯示「取消／開啟」，離開本局顯示「取消／回選單」，祝福替換顯示「取代／返回」。「開始行動」及一般「出擊／返回」不套用新樣式。
- 維持現有橫直畫幅。劇情與探索為直式，手機橫放的巨獸戰使用可用全寬。勿為排字修改畫幅、相機、存檔或戰鬥數值。
- 保留青綠切角地圖、蜂巢七鍵與搖桿。上大招、下閃避、中央普攻、左上換人、右上鎖定、左下角色技能、右下合體。評測上排為巨獸戰與跳到首領，下排為進入關卡與劇情連播。無首領的關卡隱藏對應按鈕。
- 各角色的獨立普攻、大招及各組合體技圖示依玩家指示暫緩。這些項目沒有驗收完成，也不需要自行補做。

## 版本與檔案

儲存庫為 `littlebow11549/games`，Pages 來源為共用分支 `claude/fervent-ride-4h0vjm`。交付時的遊戲提交為 `b3354e59d944d1550d30d104f60414d3469dea11`。接手時先抓取遠端，讀根目錄的 `AGENTS.md`、`docs/GPT_TAKEOVER.md`、`docs/HANDOFF.md` 和遊戲的 `PLAN.md`，核對後續提交。不要以舊版壓縮包覆蓋共用分支。

以下路徑從 `03_endless_war/` 起算。

| 用途 | 檔案與定位 |
| --- | --- |
| 首頁 | `js/main.js` 僅在 `#title-start` 建立主字與小標。繁中字標為 `css/start-zh.svg`（446 × 100），短底板為 `css/start-plate.svg`（272 × 60）。尺寸為 SVG viewBox。 |
| 確認操作 | `css/expedition.css` 使用 `css/expedition-frame.svg`（240 × 62）。只命中 `#review-confirm` 的 enter／cancel、祝福的 `button[data-confirm]`，以及含 `button.danger` 的回選單確認列。 |
| 彈窗事件 | `js/ui/quick-pass.js` 處理評測入口，`js/main.js` 處理回選單，`js/ui/hud.js` 處理祝福替換。I1 已移除 H8 監看所有彈窗首鍵並插入小標的程式。 |
| 日文字體 | `assets/runtime/fonts/ew-sprint-jp.woff` 為 Noto Sans CJK JP Black 的改名子集，附 `OFL.txt`。若新增日文按鈕字元，依同目錄 README 用 `tools/art/ew-action-jp.py` 重建。 |
| 既有布局 | `css/expedition.css` 前段也負責地圖、技能鍵位置和評測排序。不要刪除整份檔案。畫幅在 `js/core/orientation.js`，不屬於這次按鈕修正。 |
| 發布 | `js/version.js` 的 VERSION 是資產版本來源。查正式站此檔可核對實際版本。網址的 v 參數不能單獨證明已上線。 |

## 驗收與重測

1. 在首頁確認右上音樂、設定保留深底。點「開始遊戲」進片頭。另開首頁，在按鈕以外的區域長按 5 秒，看到「開啟評測模式？」後按取消，應回到首頁。
2. 進入戰鬥，依序點暫停、回選單。只有第二次確認的兩個動作鍵套用新樣式。按取消應留在暫停頁。測試時避免在有進度的本局確認退出。
3. 祝福遇到同欄位替換時，按返回重選，按取代才換卡。檢查其餘卡面和右上角關閉鍵仍是原樣。
4. 開發環境使用 Node.js、Playwright 和 Chromium。以下指令在遊戲目錄執行，伺服器保持運行，另開終端機跑測試。

```sh
cd 03_endless_war
python3 -m http.server 8047 --bind 127.0.0.1
```

```sh
cd 03_endless_war
node --test tools/tests/*.test.mjs
node tools/qa/expedition.cjs http://127.0.0.1:8047/index.html /tmp/ew-i1-controls
node tools/qa/ui-flow.cjs /tmp/ew-i1-flow 'http://127.0.0.1:8047/index.html?lang=zh-Hant' 20261214i1
```

- **已驗證**　Pages 工作 49297523526 成功。正式站 14 個檔案逐一符合本機 SHA-256。395 項單元測試全過。Chromium 模擬觸控驗證繁中 320／390、日文 375、英文 360 CSS px 寬的首頁、評測彈窗、取消與進入片頭。繁中 390 另測真實長按觸發。
- **回歸檢查**　繁中流程走過 11 個畫面。比較啟用及停用新增樣式表時，抽查的一般按鈕、文字與偽元素樣式無差異。回選單確認鍵高 44 CSS px，已驗證取消。祝福以測試資料呼叫遊戲原有介面驗證兩個分支。
- **限制**　未以實機 iPhone Safari 驗證，也未通關全部章節。舊版 `slice-smoke.cjs` 在頂層文件等待 ready 曾逾時，現行遊戲在 `#ew-h5` 內。精簡簽出缺歷史美術壓縮檔，完整專案檢查尚未全過。下次可優先在真機檢查安全區、長按取消與橫直切換。

## 設定集與參考圖

[參考圖庫](https://github.com/littlebow11549/games/tree/claude/fervent-ride-4h0vjm/docs/references/game-images) 收錄多款作品的參考素材。離線版 `Game-References.zip` 含 81 份可取得圖檔，解壓後開啟「遊戲參考資料/index.html」。部分早期聊天貼圖沒有可取用的原檔，只記錄了設計方向。

H8 設定集是上一版資料。160 頁重編本的技能已縮為第 48–49 頁，另有 9 頁手機增補與 2 頁技能摘錄。242 頁歷史工作母檔尚未取得。這次交接附 I1 畫面，後續更新設定集時應逐頁核對第 45–48 頁及手機分冊的介面，尤其是上方工具列。不要將 H8 圖冊或 H8 原始碼包當成 I1 正式站。
