# AR-093 勇氣超人：音樂全部重做，合成音效重做

- 狀態：**2026-12-29 熊隊長決定正式版改回原本配樂；首批 11 首新曲保留，可用 `?music=new` 試聽。其餘曲目暫緩**
- 主責：Kevin（音樂與音效製作）；接入、響度與循環檢查：Claude；定案：使用者試聽
- 工具：Suno（音樂）、Suno Sounds（音效）
- 先讀：[AR-092 總表與共通規則](README.md)、[逐檔清單](inventory.csv)
- 交付位置：`02_brave_guy/assets/source/audio_v2/music/`、`.../sfx/`
- 取代：[舊音樂需求 v3.0](../../../02_brave_guy/assets/records/brave_guy_record04_music.md) 的曲風。鍵名與用途沿用。

## 1. 使用者定調
**熱血搖滾和 trance 混合。** 做到兩邊都聽得出來：

- **搖滾負責力量：**破音節奏吉他、主奏吉他、真鼓手感、貝斯。
- **trance 負責飛起來：**滾動低音、琶音、鋸齒波和弦牆、蓄力上升後的爆發。
- 主歌以吉他 riff 為主，副歌吉他和合成器一起衝。
- 使用者之前說過「不需要同一種節奏做好幾個版本」，所以**每首的速度、鼓的打法、主奏樂器都要不同**，不能全是四拍大鼓。
- 不模仿特定歌手、樂團或現有歌曲。不要人聲，歌詞與喊叫都不要。

## 2. 主題旋律
先做 `bgm_title`，裡面要有一句 4 小節、哼得出來的**勇氣主題**。使用者選定後，其他曲子用它當參考音訊（Suno 的上傳音訊或 Cover 功能，方案有提供才用），讓主題在 1-4、4-1、變身、勝利、結局、製作名單再出現。做不到同一旋律時照實回報，不要說已經一致。

## 3. 曲目
| # | 槽位 | 用途 | BPM | 長度 | 混合重點 | 批次 |
|---|---|---|---|---|---|---|
| 1 | `bgm_title` | 標題選單 | 138 | 60～120 秒循環 | 開場清亮合成器琶音，八小節後主奏吉他帶出主題 riff；自信、好記 | P0 |
| 2 | `bgm_stage_1_1` | 1-1 教學大樓長廊（也作一般戰鬥備用曲） | 145 | 60～120 秒循環 | 龐克節奏吉他加反拍低音；明快 | P0 |
| 3 | `bgm_boss` | 一般魔王與登場 | 150 | 60～120 秒循環 | 悶音重 riff 對上酸性合成器；有威脅感 | P0 |
| 4 | `bgm_brave` | 變身後戰鬥（全作最熱血） | 160 | 60～120 秒循環 | 雙吉他齊奏主題，超級鋸齒波墊底，雙踏大鼓 | P0 |
| 5 | `bgm_stage_1_0` | 1-0 宿舍房間 | 122 | 60～120 秒循環 | 慵懶車庫吉他，鬧鐘節奏慢慢變成舞曲拍 | P1 |
| 6 | `bgm_stage_1_2` | 1-2 籃球場 | 136 | 60～120 秒循環 | 拍球聲當打擊，切分 riff 加碎拍 | P1 |
| 7 | `bgm_stage_1_3` | 1-3 教官室與司令台 | 132 | 60～120 秒循環 | 行軍小鼓進重 riff，哨音合成器 | P1 |
| 8 | `bgm_stage_1_4` | 1-4 校門口 | 148 | 60～120 秒循環 | 主題 riff 的小調版本，哭腔推弦 | P1 |
| 9 | `bgm_stage_2_1` | 2-1 黑森林 | 126 | 60～120 秒循環 | 木吉他分解和弦，部落鼓，迷幻合成器 | P1 |
| 10 | `bgm_stage_2_2` | 2-2 夜晚的村落 | 168 | 60～120 秒循環 | 高速刷奏加尖銳合成器，全作最兇的關卡曲 | P1 |
| 11 | `bgm_stage_3_0` | 3-0 加班的辦公桌 | 96 | 60～120 秒循環 | 清音吉他，心跳般的低音，節拍稀疏 | P1 |
| 12 | `bgm_stage_3_1` | 3-1 一樓大廳與打卡機 | 128 | 60～120 秒循環 | 打卡機、輸送帶聲當節奏，機械感 riff | P1 |
| 13 | `bgm_stage_3_2` | 3-2 開放式辦公室與茶水間 | 118 | 60～120 秒循環 | 放克切音吉他，俏皮合成器 | P1 |
| 14 | `bgm_stage_3_3` | 3-3 會議室 | 134 | 60～120 秒循環 | 同一個音型一直繞，層層加壓 | P1 |
| 15 | `bgm_stage_3_4` | 3-4 客服部與匿名留言板 | 142 | 60～120 秒循環 | 電話鈴、打字聲切碎成節奏，雜訊吉他 | P1 |
| 16 | `bgm_stage_3_5` | 3-5 頂樓老闆辦公室 | 140 | 60～120 秒循環 | 大氣銅管加重 riff，落日的壓迫感 | P1 |
| 17 | `bgm_stage_3_6` | 3-6 財務部與年終帳 | 130 | 60～120 秒循環 | 金幣聲節奏，滑棒吉他，陰險低音 | P1 |
| 18 | `bgm_stage_3_7` | 3-7 跨部門與甩鍋會議 | 152 | 60～120 秒循環 | 左右聲道兩把吉他互相推來推去 | P1 |
| 19 | `bgm_stage_4_1` | 4-1 董事長室 | 144 | 60～120 秒循環 | 管風琴、合唱音色、主題 riff 碎片 | P1 |
| 20 | `bgm_boss_folaidiKing` | 佛賴弟王 | 146 | 60～120 秒循環 | 倒數滴答，節奏越來越趕 | P2 |
| 21 | `bgm_boss_qian` | 錢大姐 | 138 | 60～120 秒循環 | 囂張街頭 riff，收銀機聲 | P2 |
| 22 | `bgm_boss_qianBiz` | 錢經理 | 134 | 60～120 秒循環 | 同一人升職版：更重、更冷 | P2 |
| 23 | `bgm_boss_lan` | 藍教頭 | 156 | 60～120 秒循環 | 軍鼓、口令般的齊奏 | P2 |
| 24 | `bgm_boss_lanMgr` | 藍經理 | 140 | 60～120 秒循環 | 軍樂變成會議節拍，機械化 | P2 |
| 25 | `bgm_boss_midKing` | 特大隻的悶幹譙 | 112 | 60～120 秒循環 | 半速重拍，低音巨大，像巨人走路 | P2 |
| 26 | `bgm_boss_kabanKing` | 加班鬼王 | 150 | 60～120 秒循環 | 鐘聲、夜班的詭異旋律 | P2 |
| 27 | `bgm_boss_duo` | 新雞與八卦蛇 | 154 | 60～120 秒循環 | 兩段主題輪流出現：尖的和滑的 | P2 |
| 28 | `bgm_boss_ganqiaoFull` | 幹譙龍 | 172 | 60～120 秒循環 | 高速雙踏，咆哮般的吉他，沒有人聲 | P2 |
| 29 | `bgm_boss_guan` | 冠老闆 | 148 | 60～120 秒循環 | 銅管、管弦加新金屬節奏 | P2 |
| 30 | `bgm_boss_jiamangKing` | 假忙森主管 | 158 | 60～120 秒循環 | 一直假裝要爆發又收掉，最後才真的爆 | P2 |
| 31 | `bgm_boss_rage` | 魔王久戰加壓 | 165 | 60～120 秒循環 | 沒有前奏，直接進副歌強度 | P2 |
| 32 | `bgm_transform` | 首次變身劇情 | 150 | 15 秒 | 15 秒：蓄力、停頓、爆開 | P1 |
| 33 | `bgm_talk` | 劇情對話 | 100 | 60～120 秒循環 | 清音吉他加柔和琶音，不搶字 | P1 |
| 34 | `bgm_victory` | 勝利短曲 | 150 | 6 秒 | 6 秒：主題 riff 最後一句加大合弦 | P1 |
| 35 | `bgm_defeat` | 戰敗短曲 | 90 | 4 秒 | 4 秒：吉他洩氣下滑 | P1 |
| 36 | `bgm_ending` | 結局過場 | 128 | 60～90 秒 | 鋼琴與清音吉他起，最後回到主題 | P1 |
| 37 | `bgm_credits` | 製作名單 | 140 | 90～150 秒 | 主題完整版，可以盡情獨奏 | P1 |
| 38 | `bgm_battle` | 一般戰鬥備用曲 | 145 | — | 不另做，沿用 1-1 | — |

**P0 先交 4 首，各兩版。**使用者選定後做 P1，再做 P2。

## 4. Suno 提示詞
可直接貼到風格欄，並開啟純音樂。BPM 生成後要實測，差超過 3 就重生。

**bgm_title**（標題選單）
```text
138 BPM, anime heroic title theme, bright trance arpeggio intro, soaring lead guitar hook, confident mid-tempo rock drums, uplifting supersaw chorus, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_1_1**（1-1 教學大樓長廊（也作一般戰鬥備用曲））
```text
145 BPM, bright pop-punk guitar riffs over offbeat trance bass, school corridor chase, cheerful and fiery, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss**（一般魔王與登場）
```text
150 BPM, heavy palm-muted metal riffs, acid trance bassline, menacing boss battle, double kick bursts, dark stabs, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_brave**（變身後戰鬥（全作最熱血））
```text
160 BPM, epic power metal fused with uplifting trance, twin lead guitars, massive supersaw, double kick, victorious transformation anthem, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_1_0**（1-0 宿舍房間）
```text
122 BPM, lazy garage rock groove slowly waking into progressive trance, alarm clock ticks as percussion, playful sleepy guitar, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_1_2**（1-2 籃球場）
```text
136 BPM, street punk rock with breakbeat trance, basketball bounce percussion, cocky syncopated guitar riff, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_1_3**（1-3 教官室與司令台）
```text
132 BPM, military snare march into industrial metal and tech trance, strict rhythm, whistle-like synth lead, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_1_4**（1-4 校門口）
```text
148 BPM, dark melodic metal with goth trance pads, minor key mirrored hero theme, crying guitar bends, nightmare gate, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_2_1**（2-1 黑森林）
```text
126 BPM, acoustic guitar and tribal toms building into psychedelic trance rock, lost dark forest, unresolved chords, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_2_2**（2-2 夜晚的村落）
```text
168 BPM, furious thrash metal with hard trance lead, burning night village, raging tremolo picking, relentless, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_0**（3-0 加班的辦公桌）
```text
96 BPM, downtempo ambient trance with clean electric guitar, exhausted empty office at night, slow heartbeat kick, lonely, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_1**（3-1 一樓大廳與打卡機）
```text
128 BPM, industrial rock with driving tech trance, time clock stamps and gears as percussion, mechanical riff, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_2**（3-2 開放式辦公室與茶水間）
```text
118 BPM, funk rock guitar with bouncy progressive trance bass, gossiping office comedy, cheeky synth plucks, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_3**（3-3 會議室）
```text
134 BPM, hypnotic looping trance sequence with tense post-rock guitar layers, endless meeting, rising pressure, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_4**（3-4 客服部與匿名留言板）
```text
142 BPM, glitch trance and noise rock, chopped phone rings and keyboard clicks as percussion, hostile distorted guitar, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_5**（3-5 頂樓老闆辦公室）
```text
140 BPM, cinematic brass with heavy rock riff and epic trance, sunset rooftop office, arrogant tycoon entrance, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_6**（3-6 財務部與年終帳）
```text
130 BPM, sneaky slide guitar groove with dark progressive trance, coins and calculator percussion, greedy vault, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_3_7**（3-7 跨部門與甩鍋會議）
```text
152 BPM, two rival guitars trading riffs left and right, fast ska-punk energy with trance build-ups, blame game chaos, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_stage_4_1**（4-1 董事長室）
```text
144 BPM, gothic pipe organ and wordless synth choir, progressive metal and epic trance, final dreamlike throne room, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_folaidiKing**（佛賴弟王）
```text
146 BPM, ticking countdown rhythm, frantic punk metal riff, playful horror trance lead, deadline monster, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_qian**（錢大姐）
```text
138 BPM, swaggering street hard rock, cash register hits, bouncing trance bass, bossy attitude, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_qianBiz**（錢經理）
```text
134 BPM, corporate industrial metal with cold acid trance, coin percussion, ruthless and heavier swagger, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_lan**（藍教頭）
```text
156 BPM, military drumline with speed metal unison riffs, hard trance kick, drill sergeant boss, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_lanMgr**（藍經理）
```text
140 BPM, mechanical march, djent style riffs, tech trance pulse, controlling manager boss, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_midKing**（特大隻的悶幹譙）
```text
112 BPM, half-time sludge metal, gigantic sub bass, slow trance gate synth, lumbering giant boss, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_kabanKing**（加班鬼王）
```text
150 BPM, haunted night shift, eerie bell melody, galloping metal riff, dark uplifting trance, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_duo**（新雞與八卦蛇）
```text
154 BPM, dual boss battle, two alternating themes, pecking staccato guitar versus slithering synth lead, chaotic rock trance, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_ganqiaoFull**（幹譙龍）
```text
172 BPM, dragon boss, blazing speed metal, roaring guitar dives, rapid double kick, hard trance climax, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_guan**（冠老闆）
```text
148 BPM, grand villain boss, orchestral brass hits, heavy groove metal, epic trance strings, arrogant power, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_jiamangKing**（假忙森主管）
```text
158 BPM, comic fake build-ups that drop out, hectic math rock riffs, hyper trance arpeggios, pretending to be busy, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_boss_rage**（魔王久戰加壓）
```text
165 BPM, instant full intensity, rage metal, hard trance, no intro, relentless final push, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_transform**（首次變身劇情）
```text
150 BPM, short transformation cue, rising trance build, one beat of silence, explosive power chord drop with hero riff, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_talk**（劇情對話）
```text
100 BPM, gentle clean guitar with soft trance arpeggio, warm conversation background, light and unobtrusive, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_victory**（勝利短曲）
```text
150 BPM, six second victory fanfare, triumphant guitar lick, supersaw chord hit, clean ending, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_defeat**（戰敗短曲）
```text
90 BPM, four second defeat sting, guitar pitch dive, fading trance pad, slightly comic, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_ending**（結局過場）
```text
128 BPM, emotional ending, piano and clean guitar growing into uplifting melodic trance rock, sunrise, hopeful, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

**bgm_credits**（製作名單）
```text
140 BPM, full celebratory rock trance anthem, extended guitar solo, uplifting chorus, end credits, hot-blooded rock and trance fusion, distorted electric guitars, live drums, supersaw synths, instrumental, no vocals
```

## 5. 音效
**使用者提供的 35 個檔保留，不要重做也不要改音色：**揮拳變化1、揮拳變化2、揮拳變化3、每次出拳的揮空破風聲（brave s13）、打擊變化1、學生出拳、一般命中三種變化（brave s04／s08／s10）、小怪倒下變化1、小怪倒下隨機音組、打擊變化2、小怪倒下變化2、打擊變化3、小怪倒下變化3、重擊命中、踢擊命中備用槽位（brave s05）、重擊／暴擊命中（brave s05）、衝刺、氣彈發射、氣功爆發、光束起手、光束收尾、勇氣滿格、氣量滿格、小天使救援復活、100連擊提示、分數結算提示、戰敗提示、防禦擋擊、Boss警示、Boss重砸、點選關卡、介面點擊、介面確認、介面返回、通知提示、切換鎖定目標、小怪倒下變化4、小怪倒下變化5、爆炸（共用震地音）、介面操作（共用點擊音）、勝利真人歡呼（使用者提供）、擊敗每個Boss的KO（使用者提供）、守關者登場。

以下 41 個是程式合成的，才要重做。新音效要和保留的揮拳、命中、光束起手放在一起聽得順，再加一點搖滾和 trance 味道：重的用吉他悶音和強力和弦當尾音，能量類用合成器。

- 秒數是現役長度，容許差 15%。`tf_` 開頭的配合變身分鏡，差不能超過 0.05 秒。
- `beam_loop` 要能接在現有的光束起手後面、收尾前面，聽不出斷點。
- 帶音高的音效用 E 小調或 G 大調，和音樂不打架。
- 先交樣本：變身蓄力、變身完成、氣功震地、光束持續、完美閃避。

| 槽位 | 用途 | 秒數 | 聲音方向 |
|---|---|---|---|
| `dodge` | 閃避 | 0.40 | 側身破風 |
| `dodge_perfect` | 完美閃避 | 0.60 | 時間變慢感：反向上掃加清亮泛音 |
| `hurt` | 主角受傷 | 0.55 | 悶擊，不要人聲慘叫 |
| `quake` | 氣功震地 | 1.04 | 地鳴、碎石，低頻收得乾淨 |
| `beam_loop` | 光束持續發射 | 2.60 | 可無縫循環的合成器主音加電流 |
| `beam_hit` | 光束命中 | 0.14 | 短電擊，可快速連播 |
| `wave` | 新敵人波次 | 1.04 | 警示鼓點加吉他一刷 |
| `combo_10` | 10連擊提示 | 0.63 | 一個和弦 |
| `combo_50` | 50連擊提示 | 0.84 | 兩個和弦往上 |
| `transform_charge` | 變身蓄力 | 2.64 | 電流加鼓點加速 |
| `transform_done`、`skill` | 變身完成 | 1.44 | 全作最爽的一聲：強力和弦加爆炸加合成器 |
| `revert` | 解除變身 | 1.04 | 能量洩掉 |
| `guilt_tick` | 罪惡感累積 | 0.40 | 沉悶心跳 |
| `guilt_crack` | 罪惡感裂開 | 0.60 | 玻璃裂 |
| `guilt_burst` | 罪惡感爆發 | 1.20 | 黑色能量炸開，低沉 |
| `spawn` | 敵人登場 | 0.55 | 短促冒出 |
| `enemy_fly` | 敵人被打飛 | 0.63 | 彈飛滑音，搞笑 |
| `mask_off` | 面具脫落 | 0.44 | 布料加鬆脫，輕 |
| `enemy_shot`、`shoot` | 敵人射擊 | 0.44 | 小彈丸，聽得出方向 |
| `junxiong_pop` | 俊雄冒出 | 1.00 | 滑稽彈出 |
| `dialog_next` | 點選下一句對話 | 0.09 | 極短紙筆聲 |
| `punch_clock` | 打卡機 | 0.40 | 機械打卡 |
| `bubble` | 對話氣泡 | 0.40 | 泡泡一聲 |
| `pan_fly` | 甩鍋飛行 | 0.50 | 鐵鍋旋轉飛 |
| `pan_hit` | 甩鍋命中 | 0.55 | 鐵鍋敲頭 |
| `chips` | 籌碼 | 0.80 | 籌碼散落 |
| `whistle` | 哨聲 | 0.63 | 體育哨 |
| `fan` | 扇動 | 0.73 | 扇風 |
| `pie` | 畫大餅 | 1.23 | 大餅落桌 |
| `folaidi_tick` | 佛賴弟出場滴答 | 0.50 | 時鐘滴答 |
| `folaidi_flicker` | 佛賴弟出場閃爍 | 0.55 | 燈管閃爍 |
| `folaidi_rise` | 佛賴弟出場升起 | 1.23 | 詭異上升音 |
| `folaidi_reveal` | 佛賴弟現身 | 1.00 | 嚇人又好笑的現身 |
| `tf_stars` | 變身分鏡星光 | 1.65 | 星光鈴音 |
| `tf_silhouette` | 變身分鏡剪影 | 1.60 | 剪影掃光 |
| `tf_glove` | 變身分鏡手套 | 0.94 | 手套拉緊 |
| `tf_knee` | 變身分鏡護膝 | 0.94 | 護膝扣上 |
| `tf_jacket` | 變身分鏡外套 | 0.94 | 外套甩開 |
| `tf_hair` | 變身分鏡頭髮 | 0.90 | 頭髮豎起的能量 |
| `tf_scarf` | 變身分鏡圍巾 | 0.94 | 圍巾風聲 |
| `tf_pose` | 變身分鏡定格 | 1.65 | 定格強力和弦 |


## P0 首輪交付紀錄（2026-12-25 21:55–21:58）
使用者回覆「都準 快做」，按已報46點上限開工。Suno v6.1 四曲各2版（40點），Suno Sounds 變身蓄力、變身完成、氣功震地各2版（6點）；已確認生成餘額9795→9749、下載額度11不變。原稿候選在 Suno，未下載、未改正式檔。音樂 `music/takes.json` commit 69ab538；音效 `sfx/takes.json` commit f1639e8；[試聽清單](../../../02_brave_guy/assets/source/audio_v2/AR093_P0_listen.md) 523c047。首輪實測標題139.1/138.6、第一關149.8/148.1（兩版超±3，待另報價重生）、Boss150/149、變身160.1/162。氣功震地B最符合，蓄力及完成兩組音色尚未達期望，需聽選與改進。尚缺光束持續、完美閃避（額外4點未核准）。每首選版後才下載、剪輯、循環/響度檢查；不擅自花費額外點數，不進 P1/P2 或改程式。主題選版前不宣稱其餘曲沿用同一旋律。


## P0 第二輪（2026-12-25 22:12）
追加4點明確核准，生成光束持續及完美閃避各兩版，合計8配樂、10音效候選，實耗50點（9795→9745）、11個下載額度及599 Visuals點未動。光束B持續較平穩、閃避A動作較合，均未剪輯或量測接縫。使用者指示「先一次性做完」「我會用按讚來選」「勇氣超人統一一張」；18檔用既有官方1254×1254圖示作封面並加A/B識別，私人歌單 https://suno.com/playlist/f71cfdeb-8248-4d95-8e16-90d5ad2503fb 包含全部18檔，已讀回確認同一封面。依規則每批報價；剩33首配樂+36種音效402點，另重試第一關10點與變身2種4點，總估416點尚未核准。按讚並通知後才收選版、下載及剪輯，未修改遊戲檔案。統一封面來源 `02_brave_guy/assets/source/pic/branding/brave_guy_branding05_icon_01_logo.png`；試聽表 commit a4a4290。


## 全款候選交付紀錄（2026-12-25 22:30 起）
使用者批准追加上限416點，一次完成。實耗416、累計466；剩餘9329生成點、11下載、599Visuals 均已核對。新增34次音樂和38次音效成功生成144候選（含3組重試），首次 dodge 的普通形容詞被服務誤當人名而拒絕、已確認退款後修正，無額外扣點。加 P0 共162候選（37配樂76版、41音效86版），全部 Suno 私人歌單遠端核對162/162且同一官方封面，A/B名稱已更新。下載0、尚未選版、沒有替換正式檔或程式。

[完整試聽及QA交接表](../../../02_brave_guy/assets/source/audio_v2/AR093_all_audition.md) 提交 82861ac，音樂 takes.json commit 7a4bfb5、音效 takes.json commit cbb7e53。全76配樂已測 BPM，5槽位兩版皆超±3：1-3、2-2、幹譙龍、首次變身、結局。第一關重試A 147.6 合格。黑森林B、特大悶幹譙A疑有人聲，待排除。短音效需依遊戲時長精剪並對聽保留音效；選版後才有母檔與波形QA，未宣稱完成循環。六個主題依賴曲目暫用標題B作參考，待按讚定案，未宣稱已確認同一四小節旋律。下一步：使用者完成按讚並通知；先檢查不足或多選的槽、確定下載額度，再交母檔；不超授權預算。先不開下一款付費生成。


## 2026-12-26 配樂選版
使用者指示已按讚幾首，其餘由 Kevin 決定。比對 Suno 最新按讚清單，本批19個按讚候選覆蓋18槽（1-1 原A及重試A都讚，取符合145±3的重試A）；其餘19槽由 Kevin 逐版聆聽分析38候選後指定。共37首精確來源，`music/takes.json` 2d41637，[配樂選版交接表](../../../02_brave_guy/assets/source/audio_v2/AR093_music_selection.md) 0aea1d3。保留全162候選及統一封面，不更動使用者按讚。7首選版超BPM±3（其中5首使用者選）；1-2籃球場兩版有疑似聲線待實聽，勇氣爆發B亦需確認自動標記；標題A定案，六首B參考主題動機未核對。未另外扣點、未下載/剪輯/量測接縫，音效41槽86候選尚未選版，不改正式檔或程式。

2026-12-26 00:26：依使用者要求，勇氣超人私人原聲帶移除39首未入選配樂。遠端核對123個 unique：37首選定配樂、86音效候選原樣保留；未刪除曲庫、未改按讚、不扣點，未下載及未更換正式檔。

2026-12-26 00:31–00:32：原聲帶只留37首入選音樂、移除曲名 A/B 與重試字樣；遠端核對37首精確ID、0音效、0版本後綴、統一封面。86音效候選源未刪除，使用者明確指示「音效不用整理。你選適合的就行」，由 Kevin 選版中，不再要求使用者按讚。未下載或額外扣點。


## 音效選版（2026-12-26 00:35）
使用者已指示音效由 Kevin 選，不用整理給他試聽。首輪5組已有聆聽結果，36組72候選補做逐版聆聽分析，合計41個選定唯一 ID。排除人聲、背景音樂、不相關音色；重試A蓄力、重試B變身完成、B氣功震地、B持續光束、A完美閃避。41組精確來源、建議裁切時點已寫入 `sfx/takes.json` 81daf02 與 [音效選版交接表](../../../02_brave_guy/assets/source/audio_v2/AR093_sfx_selection.md) cff3bfa。hurt / dialog_next / tf_glove 為較佳但需質感或波形核對；loop候選須實際驗證無縫，別名照需求重用。原聲帶37首、音效0，母檔仍在 Suno 未下載或剪輯，不改正式檔。78個入選來源所需下載額度須另確認，目前11。沒有新增生成費。

2026-12-26：隊長核准下載額度11次。首批11首 WAV 無損轉 FLAC（48kHz/16bit/stereo），PCM逐樣本SHA256一致，Git `65f8409` 共11音檔＋QA已核對；餘額0，未調整正式音檔。勇氣爆發B全曲聆聽未辨識真人聲。第二批24首待隊長儲值；1-2與一般魔王先不下載。未代購/重生成。

2026-12-26：使用者指示不再儲值，先上能用的。提交 `19ac052` 8首OGG/MP3＋預覽manifest／QA／mapping，9槽（1-1同時作battle後備）；11母檔原樣保留，3首循環疑慮保留舊曲，正式manifest未更改。待預覽三次循環實聽與Claude實機接入。第二批等1月11日方案更新。 [試玩](https://littlebow11549.github.io/games/02_brave_guy/play.html?manifest=assets%2Fmanifest_ar093_batch1_preview.json&dev=all)。

2026-12-26 預覽接入：11 首都接上 `?music=new`，共 12 槽（1-1 同時作一般戰鬥備用曲）。正式 manifest、母檔、v01 檔都沒有改。
- 用鼓點、音色、和聲、音量四項重新量接點。藍教頭 v01 數值好，沿用。其餘 10 首（含原本保留的 1-0、對話、冠老闆）改用新接點，另存 `_loop_v02`，長度 51 到 62 秒，接點疊 45 毫秒。
- 響度約 -13.5 LUFS，對話約 -15，與現役曲一致。
- 遊戲內逐槽播放：沒有空洞、爆音或疊播。**只有儀器量測，沒有人耳試聽**；接點是否順由使用者決定。數值在 `02_brave_guy/assets/records/ar093_loop_v02_qa.json`。
- 部分曲子短於原訂 60 秒，是為了換到較乾淨的接點。
- 被取代的 7 首 `_loop_v01` 已移到 `02_brave_guy/assets/_alternate/audio-unused/`，不再上傳到網站；`manifest_ar093_batch1_preview.json` 改指向 v02，舊試玩連結照常可用。

2026-12-29：熊隊長指示「勇氣超人的所有配樂先改回上一個版本」。正式預設改回原本配樂（12-26 換新曲之前的整套），新曲檔案、母檔與選曲紀錄都保留，`?music=new` 可對照。

2026-12-29 補充：熊隊長指示「變身曲可以用新版」，`bgm_brave`（變身後戰鬥）正式版改用新曲，其餘維持原本配樂。首次變身劇情短曲 `bgm_transform` 沒有合格新版，仍用原曲。
