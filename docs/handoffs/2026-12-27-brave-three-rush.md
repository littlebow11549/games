# 勇氣超人 BG-01～03｜三段狂潮、三語、雙掌光源

版本 20261227rush1，分支 [codex/brave-three-rush](https://github.com/littlebow11549/games/tree/codex/brave-three-rush/02_brave_guy)。遊戲基準 638b1f4，已包含庫同步 3c81b01。中央與總監 Codex，獨立 game-qa 複核 review。[任務清單](../../02_brave_guy/PLAN.md) 及[逐作採用表](../../game-library/USAGE.md)。本次交付試玩版，未部署遊戲或切換正式預設。

| 工作與主責 | 進度 | 候選結果 |
|---|---|---|
| BG-01 關卡／game-combat Codex、game-scene | ████████░░ 80% 8/10 | 14 個王關各有三場狂潮，1-0、3-0 原流程。待真機走位及玩家節奏驗收。 |
| BG-02 多語／game-ui locale | ████████░░ 80% 8/10 | 繁中、英文、日文已接通。待真機與玩家文字驗收。 |
| BG-03 光波／game-vfx beam | ████████░░ 80% 8/10 | 起點隨雙手。待真機及玩家演出驗收。 |

各項已做範圍決議、技能前查、規劃、基準、實作、部門自檢、總監檢閱、獨立複核。真機和玩家驗收分列。無新美術、音樂、影片、模型或付費生模，使用既有角色、場景、Logo 與特效。沿用中央驗收及正式發布授權流程。

## 入口和重現

以倉庫根目錄提供 HTTP 靜態服務。全開的評測入口沿用 braveguy.save.dev，正式進度分離。按小地圖的金色目標走入第一區，清空後跟著箭頭走，第三段後前往首領。評測專用「跳到魔王」會略過三段，驗收流程時請勿使用。

- 選關 `/02_brave_guy/?dev=all&rush=3&previewStage=all`
- 直接試玩 `/02_brave_guy/?dev=all&rush=3&previewStage=1-1`，可替換為 1-4、3-2、4-1。兩個入口的外框均在 Chromium 載入成功，16 張關卡卡片可選，1-1 出現開場對話與三道關卡邊界。
- 一般故事存檔採 `/02_brave_guy/?rush=3` 測試。無參數保留原版關卡流程，評測模式可用 `rush=old` 對照。語系可附加 `&lang=en` 或 `&lang=ja`。遊戲中心入口的語系沿用中心控制。
- 由倉庫根目錄執行，瀏覽器腳本需要 Playwright 及 Chromium，若用系統瀏覽器可設定 CHROME_PATH。

```sh
node --test --test-concurrency=3 02_brave_guy/tools/*.test.mjs
node tools/gate/gate.mjs --game 02_brave_guy
python3 -m http.server 8867 --bind 127.0.0.1
# 另一終端
node 02_brave_guy/tools/qa/rush-route.cjs http://127.0.0.1:8867
node 02_brave_guy/tools/qa/walk-route.cjs http://127.0.0.1:8867
```

## 驗收紀錄

### BG-01

- [rush-route.js](../../02_brave_guy/js/rush-route.js) 逐圖定義三個進入區、可走目標與前方邊界。使用原關卡的敵人組合和原狂潮加成 30%。只有一套敵人的關卡用 65%、82%、100% 遞增後套加成。原本直入王戰的 1-4 與 4-1 補上同章敵人。既有難度、場上上限、劇情、雙王與結算沿用。玩家未指定精確怪量，這些配比待試玩。
- [main.js](../../02_brave_guy/js/main.js) 以待出場、出生中和存活數一起判斷。殘血補兵不延長已清空的隊列。投影與位移碰撞後再次驗邊界。地面箭頭、提示、小地圖及封鎖線共用相同進度。清完不動不觸發下一段，最後走到首領區才播放登場事件。
- [地圖回歸](../../02_brave_guy/tools/rush-route.test.mjs) 16 項含 14 張真實地圖、兩個劇情例外及狹角出生。獨立 QA 抽測 2,415 段移動和 167,961 次實際怪種半徑出生，未再抽到穿越封鎖、貼身生成或無通路。54 次繞角中，3-2 與 3-5 的 12 筆大加班鬼追擊會在玩家停於牆角時提早停步。小怪追擊改用既有 0.36 窄道半徑補救，這 12 筆模擬均可追近。首領不縮身。
- [Chromium 狀態測試](../../02_brave_guy/tools/qa/rush-route.cjs) 用評測移動、快速清場及略過過場，停用逐幀繪製。16 關加重開 1-1 共 17 例通過。檢查兩種單獨未清空狀態、殘血、站立等候、防跳段、3-1 中途事件、3-2 雙王及各關原首領。另取 1-1 正常渲染的戰鬥、開路與箭頭畫面。自動清怪無法判定實際難度或時長。
- [觸控路線](../../02_brave_guy/tools/qa/walk-route.cjs) 使用瀏覽器觸控事件，驗暫停、三段指引、重新進關、反向移動、放手停步及 1-2 球場路線。軟體繪圖時改以 21 次 60 Hz 更新驗停步，避免在尚無一幀渲染前讀到舊動作。並行測試曾於重開地圖逾時。延長測試等候上限後，獨立跑完觸控及球場驗證，放手後座標不漂移且回到 idle，頁面例外 0。

### BG-02

- [i18n.js](../../02_brave_guy/js/i18n.js)、lang_en.js、lang_ja.js、index.html、play.html、opening.js、main.js、css/menu-layout.css、css/game.css 使外框、載入、片頭、選單、暫停、HUD 與提示同步切換。直接連結更新網址且保留其他參數和錨點，重整讀回選擇。英語沿用 assets/runtime/pic/game_center_brave_guy_logo_en_v2.webp，模擬載入失敗可回復原圖。窄屏多顆救援愛心以乘數顯示。
- [字典及入口回歸](../../02_brave_guy/tools/i18n.test.mjs) 對齊英日 909 鍵、插值與 16 關對話。Chromium 在 320×568、390×844、1440×900 逐語驗選單，9 組無文字溢位或載入錯誤。另驗切換、重整、片頭、暫停與遊戲中心語系。獨立 HUD 量測 320、360、375、390 寬共 48 組，任務面板與小地圖不交疊。文案語感與真機瀏海待驗。

### BG-03

- [光束定位](../../02_brave_guy/js/glow/courage-beam.js)、glow/courage-arts.js、glow/glow-fx.js、attack-art.js 與 main.js 在骨架及轉向更新後，從兩腕世界位置中點沿出招方向前移 0.10。蓄力亮點和束口一起跟隨，保留地面高度及原遠端、傷害和命中判定。無手骨時沿用替代定位。
- [光波回歸](../../02_brave_guy/tools/courage-glow.test.mjs) 及 1-1 角色實際模型側視。每秒 60 步，取 0.20～2.05 秒 112 點，途中共轉 0.8 弧度。光點與兩手 Middle1 骨節中點平均距離由 0.646 降為 0.089 個世界單位。這是指骨代理量測，仍待玩家判斷實際亮度與位置。

## 檢查和歸檔

自動測試 358/358 通過。基準 638b1f4 也能重現兩項舊測試失敗。本輪一併依現行劇情更新 progression.test.mjs 的 1-0 解鎖驗證，boss-transformation-crop.test.mjs 改讀現役三列原圖的實際尺寸及每列裁框，未改劇情或圖檔。部門閘門 03～12 自動項均通過，01、02、13、14 無自動判定，整體仍需人工驗收。未宣稱實體手機效能或玩家核准。

LIB-01 查閱基準共享庫 e738b60。採用 S05 同場景、G08 路線、T08 遭遇狀態、T07 文字適配、T03 骨架定位及 G07 回饋分離。既有運作方式足夠，未換引擎或新增後製。共用庫 [2715f79](https://github.com/littlebow11549/skill-library/commit/2715f7953127ff34da598fc8322bbc2ec8d7cb6d) 新收 E48 並補 E13、E47。[games 庫同步 3c81b01](https://github.com/littlebow11549/games/commit/3c81b01d218f41ed35e03fd9074f503c272b8e52) 包含收件索引、五作評估與證據。既有 AR-075-M1 敘述原文併回 T11 欄內，避免表尾段落阻斷收件與測試。兩庫均已回讀。無待補原件。

## 貼到新對話

以總監接手 littlebow11549/games 的 02_brave_guy，分支 codex/brave-three-rush。先讀預設分支規範、候選 docs/handoffs/2026-12-27-brave-three-rush.md 與 02_brave_guy/PLAN.md 的 BG-01～03。依 E48、E13、E47 真機複驗 14 關三段狂潮、三語及掌心光波，保留 1-0、3-0。候選未發布，待玩家確認。
