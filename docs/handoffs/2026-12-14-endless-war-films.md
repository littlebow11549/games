# 《無盡之戰》鏡淵過場 20261214f1

使用者已核准兩支剪輯並要求影片優先上線。以 7c8f1ab 為基底，僅整合影片與字幕，未合併試玩分支。查 git log --grep="Mirror films"。

- 09 過場已讀鐵則，先查 game-cinematic，採 game-art 檢查變身因果、threejs-game-ui-designer 核對字幕區、game-workflow 試播。影片在 03_endless_war/assets/review/mirror/，dijiang-v2.mp4 262 幀、bifang-v2.mp4 266 幀，皆 1080×1920、24 fps。遊戲靜音播放，保留既有樂曲和本地化台詞。
- js/ui/mirror-film.js 共用既有招式播放器。js/ui/mirror.js 第一戰後取代裂面、展翼、鐘輪破裂三個鏡頭。保留衛焰猶豫、逆轉與白芷絕望。js/ui/story.js 取代 cg23 的 l1、l2、break 三段，睜眼切神炎破曉，再接 l3。css/cinematic-ui.css 管理字幕。原劇照留在原路徑作減動及故障備援。
- 測試入口 ?quickpass=1&handheld=1&show=crossing 及 ?quickpass=1&handheld=1&show=awakening。Chromium 手機模擬驗完播、跳過、斷線和減少動態。繁中兩片、英文畢方及日文帝江字幕已看圖，獨立 QA 及總監複核通過。未實測 iOS。總閘門仍有既存限制，01、02 無自動檢查，03 slice-smoke 未通過。正式基底 stage11-art.js 超過 800 行，該檔未變更。
- 設定集待同步兩片分鏡、取代關係與原圖備選。上線後依 Pages 回傳版本和兩支 MP4 核對。
