# 天際行者｜SR-12.2 直式主畫面、SR-15 場景地圖

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r52-upright) · [直接啟動](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&lang=zh-Hant&v=r52-upright) · [製作表](../../05_skybound_riders/PLAN.md) · [地圖需求 AR-SR15](../art-requests/2026-12-30_skybound-riders_atlas.md) · [前版五位角色 AR-122](2026-12-30-skybound-tripo-live.md)

## SR-12.2

2026-12-30，中央依玩家再次指定「直式遊玩為主」製作。預設分支 `claude/fervent-ride-4h0vjm`，整合工作分支 `codex/skybound-scenery-r52`。沿用 v0.5.2 五人和前次視覺。先發布直式修正 `r52-upright`，再合併場景地圖。前次 M71 壓縮包已同 GitHub b95c2f7 的物件編號逐一核對。保留既有遊戲中心 GC-13.2 主視覺、收藏、原始模型、存檔和其他專案。

- 過去選單、HUD 與相機直接依瀏覽器寬高取景，寬視窗直接進入橫式。新增 `05_skybound_riders/js/viewport.js`。桌機寬窗預設置中 9:16，兩側用既有 environment05 天空。手機直拿滿版，觸控裝置實際橫持才切換橫版，轉回還原。舊的 `flight/` 書籤導回正式遊戲，明確要求 quick 或 dev=all 的研究入口保留。
- 共用遊戲框更新 `css/common.css`、`menus.css`、`panels.css`、`hud.css`、`portrait.css`。`js/main.js`、`studio.js`、`engine.js`、`controls.js` 及 `hud.js` 一起調整渲染、拖曳和相機。只在轉向時清除舊觸控，不複製飛行場景。更新首頁入口與資源快取鍵。
- 中央測過 `tests/portrait.cjs` Chromium 和 WebKit 390×844 → 844×390 → 390×844，有效技能、冷卻、時間、距離、座標和相機一致。`tests/studio-layout.cjs` 三語五人 450 組。`tests/portrait-primary.cjs` 從舊書籤到選角、檢視、選場、起飛、暫停，並在飛行中切 1280×800、960×540、390×844、1366×768，GL 緩衝區與玩法框比例一致。另驗 tests/menu.cjs 九個尺寸、繁英日文、設定、選角與選圖零錯誤。獨立複核 release_review 已驗證三語大圖和卡片連結、寬窗與 15 組內嵌尺寸。模擬環境沒有實體手機效能結論。
- 通用方法已同步至 [skill-library E55，eef3211](https://github.com/littlebow11549/skill-library/blob/eef3211/notes/games/E55-camera-modes.md)，檢核 0 錯誤。製圖中繼檔不隨直式補丁交付。直式入口 [9df67c9](https://github.com/littlebow11549/games/commit/9df67c9) 已[部署成功](https://github.com/littlebow11549/games/actions/runs/52691616103)。發布後核對 15 個檔案全部相符。從遊戲中心主按鈕及卡片以繁英日進入，實際起飛、施技與轉向，見 [M74 原始證據](../../game-library/records/skybound-r52-portrait/record.json)。本次未計入實體手機測試。

## SR-15

game-scene 的 characters 與 desert 按台北街廓、其他三座遊戲城市與大世界地形離線製作 16 幅底圖。中央負責互動、介面、導航及驗收。參考圖、資料來源與測試排程在製作表和需求單。尚未隨直式補丁發布。

## 貼到新對話

請接手 littlebow11549/games 的《天際行者》SR-12.2／SR-15，角色為主開發。先 fetch 預設分支 claude/fervent-ride-4h0vjm，遵守 AGENTS.md 與 LIB-01，查 skill-library、game-library/README.md、docs/HANDOFF.md、此交接、05_skybound_riders/PLAN.md 及 AR-SR15。9df67c9 直式入口與 M74 已驗。接續四城七區地圖及水面飛行。保留 AR-122 五人、直式優先和手機轉向，勿強推、勿追加扣點。
