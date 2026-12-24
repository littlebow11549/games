# E44　證據式製作與演出節奏（MengTo/Skills 方法整理）

關聯 E07（抽卡演出）、T03、S01、M20、G07 與 scene-review。來源為玩家貼上的社群介紹與原始倉庫。
只整理方法，**沒有接入任何一款遊戲**。

## 來源核實

[MengTo/Skills](https://github.com/MengTo/Skills/tree/e822e1e038c94172ed35ecf986c81249795bb7a8)，提交 `e822e1e`（2026-12-21），MIT，Copyright (c) 2026 Meng To。
實際清點 310 份 SKILL.md、12 類，與介紹相符。讀了 48 份，多數讀重點段落，其餘 262 份只看過說明。未執行其腳本，未取用圖片、模型與音檔，這些素材的授權也未逐件核對。

## 方法

1. **先寫看得到的目標。** 每次修演出，先寫關鍵一刻、截圖能判斷對錯的句子、不能壞的對照畫面。
2. **一次只改一個原因。** 同尺寸、同時間點重拍比較。同一缺點改兩次還在就換方向，查形狀、落點時間、遮擋、鏡頭或模型，不再加粒子或調同一個數值。
3. **凍結時鐘逐格拍。** 每 50ms 一格拼成連續圖，才看得清蓄力、接觸、反應與收尾的先後。
4. **先有事件表。** 出招、放手、接觸、狀態、結束各有一個時刻。命中、傷害與扣資源只算一次，特效、音效、傷害數字都讀那份結果。
5. **反應落在接觸那一刻。** 一次性標記用「前一刻 < 標記 且 標記 <= 這一刻」判斷，掉格也不會漏。每次出招、每個目標各有編號，避免重複扣血。
6. **元素靠動法區分。** 水有弧線與回落，電是折線且一次一道，冰從接觸點長出，火底部固定、上方撕裂。灰階播放仍分得出才算過。
7. **先輪廓後光效。** 關掉光暈，輪廓還在才合格。只讓小核心全白，保住角色臉、盾牌與預警。
8. **複核者沒有參與製作。** 先看連續圖寫下看到什麼，再對照招式說明。原作打 0～10 分，本專案改記「哪一格、什麼問題、下一步」。

## 補充筆記（2026-12-24 第二批）

都是讀來的做法，第一次使用先做代表樣。

| 用途 | 做法 | 少了它會怎樣 | 原文 |
|---|---|---|---|
| 金屬材質 | 暗環境放幾塊很亮、邊緣清楚的光板，粗糙度要有變化，邊緣倒角 | 灰灰的像塑膠 | `3d/3d-metal-material` |
| 花瓣、落葉 | 繞長軸翻面，側面時橫移最快，正反面兩張圖，每片速度不同 | 像彩帶，很快看出規律 | `web-design/falling-leaves` |
| 拖尾 | 依移動距離生成，不依時間，每格設上限 | 快速移動變斷點，停住時堆成一團 | `web-design/pointer-trail-emitter` |
| 命中音效 | 對接觸那一格，剪掉開頭空白，輪播 2～3 個變化，中斷就取消 | 聲音早到、連打疊音 | `game-development/author-game-foley` |
| HUD | 在最亮與最暗兩張實際畫面排版，每區固定一個排版負責人，數值讀同一份狀態 | 實際背景一變就看不清 | `game-development/build-wayfinder-hud` |
| 素材選型 | 主角用綁骨模型，道具可用程式幾何，圖示與背景用 2D 圖 | 全部硬轉 3D，浪費工時與容量 | `game-development/build-hybrid-game-assets` |
| 效能 | 逐層關閉找瓶頸，先砍裝飾，不砍可讀性 | 盲目降畫質 | `game-development/optimize-threejs-games` |

CMS 與活動頁的查表版在 cms_system 的 [設計學習筆記](https://github.com/mootech-asia/cms_system/blob/main/docs/DESIGN_STUDY_NOTES.md)，含其他原文索引。

## 實測範圍

在 CMS 卡包活動頁（390×844，軟體渲染）試過第 3 項：Playwright `clock.install` 之後必須 `pauseAt`，否則時間仍會自己走。加上後 32 格間隔全為 50ms，兩次重拍的狀態切換時間相同。CSS 動畫不歸假時鐘管，要另外推進 `document.getAnimations()`。
可用的完整程式與限制見 [cms_system 的 evidence-method.md](https://github.com/mootech-asia/cms_system/blob/main/.claude/skills/ui-craft/references/evidence-method.md)。

**四款遊戲都沒有試過。** 遊戲若用固定步長或自己的主迴圈，要先確認它讀的是 `performance.now` 或 `requestAnimationFrame` 的時間。此法只驗時機與構圖，幀率與手感仍要用真實時間和實機。

## 選用與不採用

- 可再查的原文：`game-development/game-vfx`、`game-combat/game-dev-combat-skill-polish`、`game-combat/lightning-energy-skill-vfx`、`game-development/aaa-realism-persistence`、`codex/web-technique-to-skill`。
- 不採用自評分數、多代理評審、React／GSAP 程式與付費生圖、生模服務。
- 閃電模組以 three r170 驗過（原作者標示），與勇氣超人、無盡之戰版本相同，但仍要在評測入口試過效能與畫風才考慮。

## 建議第一步

下次修勇氣超人或無盡之戰的命中時，挑一招，用現行版本拍一張連續圖，先看傷害數字是否早於接觸，再決定改什麼。

續接提示詞「查 E44，選一招拍 50ms 連續圖，寫出接觸在哪一格、反應在哪一格，一次只改一個原因後重拍比較。」
