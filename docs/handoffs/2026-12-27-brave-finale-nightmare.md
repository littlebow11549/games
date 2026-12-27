# 勇氣超人｜最終王與惡夢超人招式框

2026-12-27，中央及總監 Codex。延續 [BG-01～03](2026-12-27-brave-three-rush.md)。分支 codex/brave-finale-nightmare，起始 418add0，後續已納入預設分支 78a6519 的共用庫紀錄。[試玩提交 09c7ff4](https://github.com/littlebow11549/games/commit/09c7ff49a8d0bb6cfed106cf9ae783ebcdd165cd)，快取版 20261227night1。正式遊戲維持 845f29a，這次沒有發布遊戲。

| 工單 | 主責及承辦 | 製作與實裝 | 進度與待辦 |
|---|---|---|---|
| BG-01a 最終關 | game-combat，beam、Codex | 4-1 直入夢魘超人戰，已接登場與覺醒。保留原本戰中增援 | ████████░░ 80%（8/10）真機、玩家驗收待辦 |
| BG-04 招式框 | game-ui，Codex | 惡夢超人玩家四招及 1-4 首領四招、拳擊與戰鬥喊話。已接三語及動態偏好 | ████████░░ 80%（8/10）真機、玩家驗收待辦 |

總監同場複核、game-qa 獨立複核 review。已查預設分支 AGENTS.md、game-library/README.md、最新交接與技能庫 2715f79，設計調用見 [PLAN](../../02_brave_guy/PLAN.md)。沿用 E48、E40、E13、T07、S05。新增驗證做法已同步 [skill-library 2a9f030](https://github.com/littlebow11549/skill-library/commit/2a9f0309d95e9e5282ae42a6148765bef5f7da89) 與預設分支 [78a6519 採用紀錄](2026-12-27-library-cast-layout.md)。無新增原始素材、技能包或影片。

## 接入與複測

在專案根目錄開 HTTP 服務，以 /02_brave_guy/ 為入口。評測參數不修改一般存檔。

- `?dev=all&previewStage=4-1` 測開場讀完和跳過。js/rush-route.js 排除 4-1，js/main.js 取王前 7 單位的可走位置，對話完成即進原首領演出。實際入口兩次量測角色位置 (0, −0.846)，王在 (0, −7.846)，無前置敵人或閘門，登場後只有 incubus。原本的王戰補兵是戰中機制。
- `?dev=all&previewStage=1-4&previewCharacter=nightmare` 直接選惡夢超人。試四招，按「跳到魔王」可測雙方互放。只在 dev=all 使用角色參數。其餘關卡用 `?dev=all&previewStage=all`。
- BG-04 沿用 assets/runtime/pic/ui/gui-v2/brave_guy_gui_hero_portrait_nightmare.webp 和 js/character-art-data.js 所存 dialogue11 的三語核准字串。js/nightmare-callout.js 與 css/nightmare-callout.css 分層處理斜切肖像、網點、描邊文字及金色大招。保留原圖集避免破壞 hell、incubus 共用招式。玩家左、首領右，施放與切語言時重算空間。短直向保留按鍵位置，收合任務時調整小地圖與首領血條，出招時暫藏重疊的玩家戰鬥閒聊。
- Chromium 跑 tools/qa/rush-route.cjs 共 18 例，包含 13 關 39 段、1-0、3-0、4-1 直入及重開、切回 1-1。另以 tools/qa/route-cinematics.cjs 指定 4-1 驗出場、覺醒、勝利、結局與字幕。獨立比對其餘王關怪種、數量、閘門及路徑點不變，補兵可達 66/66。
- tools/qa/nightmare-callout.cjs 從外框實測。繁中、英文、日文，實際內框 390×693、320×568、475×844、844×390、1366×768，213 項通過，另驗減少動態會清除。修正極限寶石、鎖定鍵、首領條與任務欄相撞，直向雷達尺寸切換取消過渡，390、475 寬度另驗展開任務。390×844 直接遊戲同鏡看第一招、必殺、王喊話與雙方出招。未驗實機及所有手動放大雷達組合。
- Node 359/359 通過。tools/gate/gate.mjs 的 03～12 通過，01、02、13、14 無自動關卡，整體未判定可發版。

## 貼到新對話

以總監接手 littlebow11549/games 的 02_brave_guy，先讀預設分支規範及 codex/brave-finale-nightmare 的 docs/handoffs/2026-12-27-brave-finale-nightmare.md。BG-01a、BG-04 試玩版 09c7ff4 待真機與玩家驗收，正式版仍為 845f29a。
