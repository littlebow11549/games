# 勇氣超人｜全場景升級：給 GPT 的設計需求（2026-12-03）

本文件可直接整份交給 GPT。依 [AI 遊戲美術 4 步視覺工序](../../../docs/references/2026-12-02-ai-game-art-4-steps.md)：每關先鎖「三色比例＋材質詞＋禁用色＋主光源」，再出一張完整場景參考圖。1-0 已由使用者認可，作為全系列的品質與風格基準。

## 交付規格

| 項目 | 規定 |
|---|---|
| 張數 | 每關 1 張場景概念圖，共 16 關（1-0 已完成，需 15 張） |
| 尺寸 | 直式 9:16，建議 1080×1920 以上；PNG 或 WebP |
| 視角 | 由上往下約 45° 的等角俯視，能看到**整個關卡範圍** |
| 存放位置 | `02_brave_guy/assets/source/pic/scene/` |
| 檔名 | `brave_guy_scene{編號}_{關卡}_{英文代號}_concept.png`，例如 `brave_guy_scene02_1-1_corridor_concept.png`（編號見下表） |
| 改稿 | 同一關重出時加 `_v2`、`_v3`，舊稿不要刪 |
| 禁止 | 圖上不可有任何文字、數字、UI、角色、浮水印 |

**品質基準：** `brave_guy_scene01_1-0_dorm_concept.webp`（粉彩夢境宿舍）。所有關卡的筆觸、圓潤造型、道具細節密度與光影處理都要和它同一系列。

## 共用提示詞（每關都要貼在最前面）

```text
Top-down 3/4 isometric game stage concept art for a mobile action game, portrait 9:16, 1080x1920.
Show the WHOLE playable arena in one view: one large open floor taking about 60% of the image,
wide enough for crowds of 40+ enemies. Keep the central floor clean and readable (no props in the
middle half). Exit / goal at the top centre. Props and landmarks only along the edges and corners,
fully visible in frame, with soft contact shadows under every object.
Stylized hand-painted chibi game art, soft rounded shapes, cartoon proportions, high-detail props,
same series as a pastel dream dorm room (cozy but slightly uneasy dream world of a young man's mind).
NO neon purple, NO pure black, NO saturated electric blue, NO text, NO letters, NO numbers,
NO UI, NO characters, NO watermark.
```

## 各關提示詞（接在共用提示詞後面）

世界觀：主角在夢裡走進自己的內心。校園「有秩序但歪斜」、荒野「沒有路」、職場是「校園改建的」（灰白日光燈，唯一的顏色是主角找回的紅）、終章是三個世界的碎片漂在霧裡。

| 編號 | 關卡 | 名稱（副標） | 英文代號 |
|---|---|---|---|
| 01 | 1-0 | 宿舍房間（不想面對今天） | dorm ✅ 已完成 |
| 02 | 1-1 | 教學大樓長廊（拖延與期限） | corridor |
| 03 | 1-2 | 籃球場（說不出「不要」） | court |
| 04 | 1-3 | 教官室與司令台（不敢說「你是錯的」） | discipline |
| 05 | 1-4 | 校門口（惡夢超人） | gate |
| 06 | 2-1 | 黑森林（沒有人告訴我往哪走） | forest |
| 07 | 2-2 | 夜晚的村落（地獄超人） | village |
| 08 | 3-0 | 加班的辦公桌（好久不見） | desk |
| 09 | 3-1 | 一樓大廳與打卡機（下不了班） | lobby |
| 10 | 3-2 | 開放式辦公室與茶水間（小圈圈與甩鍋） | openoffice |
| 11 | 3-3 | 會議室（無限會議） | meeting |
| 12 | 3-4 | 客服部與匿名留言板（惡言惡語之牆） | callcenter |
| 13 | 3-5 | 頂樓老闆辦公室（冠老闆） | bossroom |
| 14 | 3-6 | 財務部與年終帳（又是過路費） | finance |
| 15 | 3-7 | 跨部門與甩鍋會議（這不是我的業務） | crossdept |
| 16 | 4-1 | 董事長室（夢魘超人） | core |

### 02｜1-1 教學大樓長廊（拖延與期限）
```text
Scene: an open-air school corridor courtyard in late afternoon. Long walls of lockers and classroom
doors along the sides, wall clocks that droop slightly as if melting (procrastination), blank red
deadline tags and sticky notes fluttering near the walls, a small pond with a stone waterfall in one
corner, hedge planters. Exit at top: double doors of the teaching building.
Palette 60% warm sandstone and cream floor tiles / 30% sage green lockers and hedges / 10% tomato red tags and clock faces.
Materials: glazed tiles, painted steel lockers, mossy stone, paper.
Lighting: soft late-afternoon sun from the upper left, cool shade under the corridor roof, warm glow from the exit doors.
```

### 03｜1-2 籃球場（說不出「不要」）
```text
Scene: an outdoor school basketball court at night. Two hoops on the side edges, court lines painted on
the floor, wooden bleachers along one side, chain-link fence with climbing vines, a scoreboard frame with
a blank face, scattered sports bags and a few coins on the ground near the bleachers.
Palette 60% teal-green court surface / 30% warm honey wood bleachers / 10% orange basketball and floodlight glow.
Materials: rubber court, varnished wood, chain-link metal, canvas.
Lighting: cool night ambient, two warm floodlights casting pools of light on the court corners.
```

### 04｜1-3 教官室與司令台（不敢說「你是錯的」）
```text
Scene: a school assembly square in front of the discipline office. A raised stone podium (stage) with a
flagpole and limp red flag at the top centre, blue-grey stone steps, a heavy desk with a whistle and a
stack of blank demerit slips beside the office porch, rows of potted plants standing at attention.
Palette 60% slate-grey flagstone / 30% dark varnished wood / 10% red flag and stamp ink.
Materials: cut stone, lacquered wood, cloth, brass whistle.
Lighting: overcast cool light, harsh spotlight on the podium; warm lamp inside the office window.
```

### 05｜1-4 校門口（惡夢超人）
```text
Scene: the school front gate at dusk, a boss arena. Tall iron gates at the top centre, a guard booth,
lavender-wing building silhouettes behind, fallen leaves swirling, long stretched shadows across the
paving, a sense that the gate is far too big.
Palette 60% dusky lavender-grey paving / 30% amber sunset light / 10% crimson leaves.
Materials: wrought iron, brick, stone paving, dry leaves.
Lighting: low amber sunset from behind the gate, cool violet shadows filling the foreground.
```

### 06｜2-1 黑森林（沒有人告訴我往哪走）
```text
Scene: a dark enchanted forest clearing with no clear path. Wooden signposts pointing in many
contradicting directions, mossy boulders, giant roots framing the edges, clusters of softly glowing
mushrooms, fallen logs. Exit at top: a narrow gap between two ancient trees with faint warm light.
Palette 60% deep moss green / 30% bark brown / 10% warm firefly gold.
Materials: moss, bark, wet stone, glowing fungus.
Lighting: very dim cool moonlight through the canopy; small warm pools from mushrooms and fireflies only.
```

### 07｜2-2 夜晚的村落（地獄超人）
```text
Scene: a wooden village at night, a boss arena. Timber houses around the edges with every window lit,
a stone well, hanging paper lanterns, a low stone perimeter wall, a shrine-like gate at the top centre
with dark plum-coloured flames (not neon) flickering in braziers.
Palette 60% blue-grey weathered wood / 30% warm lantern amber / 10% dark plum fire.
Materials: weathered timber, paper lanterns, rough stone, iron braziers.
Lighting: cool night ambient, warm amber pools under every lantern, an ominous plum glow at the gate.
```

### 08｜3-0 加班的辦公桌（好久不見）
```text
Scene: a dark open-plan office late at night where only one desk is lit. The lit desk sits at the
bottom-centre with a desk lamp, a framed award wall behind it, a grey knitted scarf hanging on the chair,
cold coffee. Rows of empty desks with dark monitors fade into the edges; the classroom-style clock on
the wall. Exit at top: an elevator door with a thin line of light.
Palette 60% cool grey carpet and partitions / 30% muted beige desks / 10% the single warm red of the scarf tassel and lamp.
Materials: carpet, laminate, frosted glass, knitted wool.
Lighting: almost dark cool blue-grey; one strong warm desk-lamp pool as the only focal light.
```

### 09｜3-1 一樓大廳與打卡機（下不了班）
```text
Scene: a corporate ground-floor lobby built inside an old school. A giant punch clock shaped like the
school gate stands at the top centre, a glass revolving door behind it, pale marble floor, an elevator
recess on one side, a reception counter and potted plants on the other, a canopy overhead.
Palette 60% pale cool marble / 30% brushed steel and glass / 10% warm red punch-clock light.
Materials: polished marble, brushed steel, glass, leather.
Lighting: flat white fluorescent ceiling light, cool daylight from the door, one warm red glow from the punch clock.
```

### 10｜3-2 開放式辦公室與茶水間（小圈圈與甩鍋）
```text
Scene: an open-plan office where faded basketball-court lines still show on the floor. Clusters of
cubicles along the sides forming little cliques, a pantry corner with a coffee machine, framed coffee
counter and satin tiles, a few frying pans lying around (blame-shifting pun), a water cooler.
Palette 60% light grey floor with faded court lines / 30% sage partition panels / 10% copper frying pans and red mugs.
Materials: carpet tiles, fabric partitions, satin ceramic tile, copper.
Lighting: white fluorescent strips, warm pendant light over the pantry counter as the focal point.
```

### 11｜3-3 會議室（無限會議）
```text
Scene: a meeting room that never ends: a very long conference table running toward the top, endless
identical chairs, whiteboards with blank charts on the side walls, a presentation stage and projector
screen at the top centre glowing pale, directional carpet pattern.
Palette 60% cool blue-grey carpet / 30% walnut table and chairs / 10% warm projector light and a red marker.
Materials: walnut veneer, carpet, whiteboard enamel, fabric.
Lighting: cool ambient, a warm cone of projector light at the top as the only focal light.
```

### 12｜3-4 客服部與匿名留言板（惡言惡語之牆）
```text
Scene: a customer service floor with rows of headset stations along the sides, a huge anonymous
message wall at the top centre covered in overlapping blank sticky notes and scribbles (no readable
text), service screens, tiled suites.
Palette 60% mint-grey floor and desks / 30% soft pink sticky notes / 10% red alert lights.
Materials: laminate desks, foam headsets, paper notes, tile.
Lighting: mint-pink fluorescent ambient, a warm red pulse from the message wall as the focal point.
```

### 13｜3-5 頂樓老闆辦公室（冠老闆）
```text
Scene: a rooftop boss office for an eagle-headed boss. A golden perch and a huge executive desk at the
top centre, a panoramic window wall with a night city skyline, a low terrace railing and lounge seating
along the edges, a framed poster of a big painted pie (empty promises) with no text.
Palette 60% charcoal-plum stone floor / 30% gold and brass / 10% warm red leather.
Materials: polished stone, brushed gold, leather, glass.
Lighting: cool city night through the windows, warm golden spotlight on the perch and desk.
```

### 14｜3-6 財務部與年終帳（又是過路費）
```text
Scene: a finance department with a recessed bank vault door at the top centre, rows of filing cabinets
along the sides, brass railings, marble floor, small stacks of coins and blank receipts, a toll-gate
style barrier arm (pun on "toll fee").
Palette 60% cream marble / 30% warm brass and dark wood cabinets / 10% red ledger covers.
Materials: marble, brass, steel vault, paper.
Lighting: cool ceiling light, warm brass reflections and a golden glow from the open vault.
```

### 15｜3-7 跨部門與甩鍋會議（這不是我的業務）
```text
Scene: a cross-department briefing hall with side colonnades and wall sconces, a layered entrance at the
top centre, a central reading island removed (keep floor clear), department signs as blank coloured
banners, frying pans hanging and flying between the departments (blame-shifting pun).
Palette 60% slate and timber floor / 30% cream colonnades / 10% copper pans and red banners.
Materials: slate, timber, plaster columns, copper.
Lighting: cool ambient, warm sconces along the colonnades, focal warm light at the entrance.
```

### 16｜4-1 董事長室（夢魘超人）
```text
Scene: the final core arena. A broken platform floating in deep indigo fog, made of fragments of the
dorm, the campus, the forest and the office fused together; a lone executive desk at the top centre;
crystalline rift cracks in the floor; floating pieces of the earlier stages around the edges.
Palette 60% deep indigo-violet fog (not black) / 30% muted fragments of earlier palettes / 10% warm white-gold rift light.
Materials: cracked stone, fractured crystal, wood and carpet fragments.
Lighting: dark cool ambient, a strong warm rift glow under the desk as the single focal point.
```

## 回傳後的流程（Claude／Codex）

1. 檢查檔名、尺寸、無文字、與 1-0 同系列；不合格的列出原因請 GPT 重出。
2. 每關逐張在對話中展示，使用者認可後才製作 3D。
3. 3D 依參考圖建模，一律放在 `?scene=claude` 預覽開關後；新場景可擴大關卡範圍（使用者 2026-12-03 同意新場景方向）。
4. **一次替換**：使用者指示「等全部做完後一次替換」。16 關全部完成並逐關驗收前，正式場景一律不動；全部通過後再一次切換為預設，並保留舊場景可由開關切回對照。
