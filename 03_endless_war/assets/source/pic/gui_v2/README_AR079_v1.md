# AR-079 無盡之戰 GUI 全局升級 V1
2026-12-26｜十三頁設計視覺目標，先審圖，不改程式／玩法／正式圖檔。依現況逐頁使用 GPT ImageGen，末世魔導、黑金冰玉、青銅雲雷紋、右下收切，資訊如戰術終端。勝利與全滅分別用金光神徽與裂紋冷鐵，設定為機械齒輪，祝福為青銅祭器，出擊為戰術羅盤，不重複獸面。

12 張直式 780×1688，13 橫式 1688×780，總覽3154×2076按原順序 7+5+橫式。原生853×1844／1844×853完整檔保留。所有可接入元件須此板通過後另拆，不使用整頁圖當UI。以下為原畫、按鍵、尺寸逐頁檢視，仍需 Claude 實機同頁、三語、熱區與對比驗收。
- 01 原標題、官方字標、主角與景圖：中段完整貼回；原圖區域 SHA 一致，工具鍵與開始鍵換新。
- 02 真實世界地圖由原截圖作底，六個原座標節點標籤/地圖工具換新；中央原畫像素一致。現況06/06，不虛構當前關卡/鎖定狀態，完整四態待元件。
- 03 地圖區既定原畫與字標保留；兩小關由按鈕升成卡，角色頭像由原截圖貼回。
- 04 選隊3+2排列/原角色頭像來自現況，保留選中號碼；角色未解鎖部分原樣深色。
- 05 原背景圖保留，僅上工具及下對話框美化。
- 06 原三主角截圖美術貼回，任務頭板改戰術羅盤。
- 07、10 原實際戰鬥畫面、主角及七鍵全區 SHA 相符，僅頂端 HUD 更新；小地圖內容與三頭像復原。
- 08 暫停／設定用青銅機械刻紋，不重覆獸面。語言、難度、切換鍵、音量80/90保留。
- 09 三張原精靈卡的插畫區貼回，原三選內容、4%、+100%、+20%、15/25數值保留；傳說暖金，普通冰玉。
- 11/12 勝利金徽與敗北裂紋冷鐵明確區隔，數值、重試、下一關及返回不改。
- 13 生圖版有8顆較小玉，正式審圖版以真實原分層重組，非虛構巨獸。採 arena-art.js / arena.css 已有45%寬／71%高／底13%槽位，原 `bg/duel/bifang_0.webp+_1.webp`、`bg/duel/beasts_0.webp`、kaiju01六層 city plate、原 `ui/kaiju_orb.webp`。共8顆，直徑152圖像px（844展示寬為76px），在兩排留出兩隻原巨獸頭臉。靜態排放示意，不宣稱真正遊戲熱區、動態、縮放已接入；重組為中立姿勢，非原攻擊時點重播。保留對決原 header 數值及 footer 文案，後續由 Claude 仍沿原互動邏輯驗證。

參考 `docs/art-requests/gui-2026/refs/endless-war/01…13.webp`，AR-091以及遊戲設計系統。QA json 含精確尺寸、SHA256、原圖受保護區域的像素雜湊。同一套再轉元件前須使用者認可、文字由程式排、實機檢查。

## 生成共同提示
AR-079 Endless War high-end Chinese mobile game GUI paintover of an actual existing screen. Preserve canon artwork, logo, character identity and every existing feature, exact scene art where visible. Design language: post-apocalyptic magitech tactical terminal with ancient Eastern Chinese bronze cloud-thunder patterns, premium dark navy/ink panels (#14161A, #242A40), blackened bronze beveled frames, warm antique gold #FFDC8C for primary and pale ice jade #8DE7D9 for tactical details, subtle engraved circuit/rune geometry, restrained dark teal glow, dominant right-bottom clipped corner. Functional information readable, hierarchy and spacious layout, no generic medieval fantasy gold frame, no Japanese motifs; crisp traditional Chinese text and tabular numerals, high contrast, 44 px touch target. Use original page content and visual hierarchy exactly; not a new game. Tall portrait 780×1688 ratio 0.462:1, keep full original page; only rework UI art, no invented controls or story. 

## 單頁增補提示

### 01
Title: keep exact Endless War flaming bird official logo, original adult hero on city balcony, original sky/panorama, all original visual art, camera and crop. Rework top-left replay animation, music and settings controls into matching blackened bronze/ice jade angular compact tool icons with real captions where existing. Make existing 開始遊戲 button a decisive tier-one forward action, warm gold and refined angular dark bronze edges, no new menu, no text other than source.

### 02
World map must remain the original full region map as present, never repaint the terrain or rearrange nodes. Refine the title 世界地圖 top and existing back/settings controls. Larger readable marker labels exactly existing locations in their original coordinates (崑崙核心, 鏡淵, 荒原礦場, 雷暴浮城, 沉沒港區, 末世都市), each distinct dark bronze/ice jade tactical inset with genuine existing icon, readable. Current/available/complete/locked distinguish by shape, thick outline, dot or tiny check/lock only if original status known; do not invent progress—show source markers. 06/06 count original bottom right. Keep map as star actor, no overlay big panel.

### 03
Stage and formation. Keep existing logo, city illustration upper region, original heading 末世都市, mission line, 1-1 中央車站 and 1-2 反應爐街區. Improve this pair from tiny similar buttons to two mini mission cards, one selected gold, one quiet ice-jade/dark, stage-name and thumbnail/abstract room mark, preserve existing stage count and positions. Keep 出擊編成, 更換隊員 and exact three original character portraits 衛焰 沈霆 白芷, roles. Make 開始行動 single primary gold clipped action bottom, back/settings top original.

### 04
Formation selection modal, darkened original screen behind. Retain heading 選擇出擊隊員, close X, source text and exact 5 cards in original 3 up/2 down array, top three selected numbers 1/2/3 and portraits of 衛焰 沈霆 白芷, lower locked 月璃 海瀾. Preserve original character art. Use engraved black bronze angular card frames, selected number tabs and color-coded outline differentiated muted orange/purple/ice jade, de-emphasized locked rows without suggesting new unlock. Exact buttons 預設編隊 and 確定. No changes to existing count or characters.

### 05
Story dialogue screen: keep entire same cinematic city scene including camera, dusk lighting, canal, station and blue tower exactly. Refine only top 1x, play and 跳過 tools into restrained bronze tactical buttons and bottom dialogue strip as elegant navy/bronze right-cut panel with exact existing dialogue 無限動力照亮了整座城市，夜晚亮如白晝。, 1/6 and 點擊繼續. Keep visual illustration full; don't cover more scene.

### 06
Departure brief. Keep original dark blur behind modal, heading 1-1 末世都市・中央車站 and target 前往交通管制塔，恢復車站電源, exact original three character portraits and names 衛焰 沈霆 白芷 as source, VS and original orange concentric small beast indicator, exact boss name 巢穴之主・小型巨獸. Replace generic gold beast header with a distinctive tactical mission compass seal, bronze circuitry, icy jade accents. Preserve button pair 出擊 primary gold, 返回 quiet secondary; no new information or heroes.

### 07
Live battle screen. Keep EXACT gameplay environment, hero placement, seven existing hexagonal battle button shapes and icons/positions/sizes, joystick, bottom full-energy gauge, all source names and values. Only upgrade top allies status row, objective strip, room label 月台出口, minimap frame and pause: unified angular blackened bronze and jade tactical frame with modest sharp gold accent, minimal occupied screen space; no more clutter. Original camera/scene and seven combat icons remain unchanged.

### 08
Pause modal. Replace repeated beast-gold header by distinct bronze gear/dial, mechanical tactical seal (not creature face). Keep exact label 暫停, X and three language choices 繁體中文 English 日本語, difficulty 簡單 普通 困難, original explanation, 靜音 toggle, 音樂音量80 and 音效音量90 sliders, 減少動態 and 過場自動播放 toggles, 操作說明 and 回選單. Preserve exact values and states. Severe dark navy/black bronze tactical terminal with ice jade selected state, elegant settings grid, gold primary action.

### 09
Blessing selection. Keep exact three original blessing creature illustrations and choices 節拍登場, 豐年, 和鳴, rarity tags and all shown effects and numbers. Make three card frames distinct by rarity but same layout, legendary warm burnished bronze with gold chevron and stronger engraved cloud motif, ordinary icy jade fine line and clear label; replace generic beast header with luminous open bronze artifact/ritual seal conveying blessing. Warm bronze edge and navy; do not change card count, text or underlying art.

### 10
Boss battle. Preserve EXACT original gameplay camera, floor, boss 朱厭 and character, original minimap, seven hexagonal buttons and icons/positions/sizes, joystick, energy bar, ally names and existing numbers. Improve top three status, objective line 進入反應爐中庭，擊敗朱厭, room name 反應爐中庭 and BOSS 朱厭 HP and minimap as unified same tactical angular bronze/ice jade HUD, red boss vitality with clear readable name, keep positions. No new controls, no changes to scene.

### 11
Victory result modal. Existing 1-2 過關, displayed time 0:02, 擊倒0, 碎片0/1, 祝福0, 下一關 and 回選單. Distinct triumphant luminous warm-gold ancient bronze phoenix artifact and fine upward jade highlights, engraved celebration sunburst, strong big gold result heading, navy black result card with stable metric anchors, subdued secondary action. Do NOT reuse generic repeated beast face, do not add rewards or scores or mechanics. Keep two buttons and exact current numbers.

### 12
Defeat result modal. Existing 全滅 title, time0:01, 擊倒0, 碎片0/1, 祝福0, existing explanatory text, 重試 and 回選單. Distinguish immediately from victory: desaturated dark iron, broken bronze seal, muted deep crimson warning edges and faint cool smoke, no cheering effect, no gold beast face, clear red warning header. Keep primary retry in gold to match existing action language and second quieter; not horror, no invented loss/score.

### 13
HORIZONTAL LANDSCAPE 1688×780 (NOT portrait). Existing giant beast clash battle, preserve both original beast art, existing header labels and numbers 畢方100/100 and 朱厭90/90, 0/5 pips, central pause, 第1回合, 我方0：巨獸2 and exact footer 點青玉搶先手，紅叉扣1分. Eight existing jade objects: visually reduce each to 62–68% of prior diameter, use compact lower combat-layer clean distribution with all eight separate and accessible, no extra ninth orb. Keep same interaction and jade object identity; no added UI or removal of combat. Reveal both giants and original combat art; unified thin bronze ice-jade tactical frame, clear side health and pips. Leave hero/foe unobscured in middle and no imagined new scene. Exact 1688×780 landscape.

