# AR-045 無盡之戰：遊戲配樂（Suno）

- 狀態：待製作
- 發單部門：中央
- 需求對象：使用者／Suno
- 付費：使用者自己的 Suno 方案

## 使用者 2026-12-11 定案
- 「我決定重新設計整個遊戲的音樂 我改用Suno」。
- 專輯《無盡之戰》改成劇情與氛圍的參考，遊戲裡不直接用原曲。
- 配樂用純演奏、可循環的曲子。只有片頭 OP、片尾 ED 有人聲。
- 巨獸決戰的配樂（K01～K06）等玩法定案再開。
- **例外（使用者 2026-12-11：「新作的3首直接收錄就行」）**：隱藏章新作的 3 首直接用原曲，不重做，對應照 STORY：

  | 原曲 | 用途 | 取代的 ID |
  |---|---|---|
  | 青铜之钟 | 鏡淵探索 | z6-explore |
  | 實惟帝江也 | 真相揭露、鎮壓 | s-reveal |
  | 逆神之意 | 帝江最終戰 | b6-dijiang |

  請上傳這 3 首的原檔（WAV 或 MP3 320k），檔名用 `endless_war_bgm_<ID>.wav`。下表這 3 列不用在 Suno 生成。

## 共同風格（每首的 Style 都會帶到）
- 少年漫畫動畫的熱血管弦樂，加上山海經古風樂器和魔導科幻電子：
  - 古風樂器：編鐘、二胡、古箏、笛子、大鼓；
  - 電子：合成器 pad、脈衝貝斯。
- 每區用不同的主奏樂器和主色。主角主題動機（衛焰）在選單、首領、片頭片尾重複出現。

## 怎麼在 Suno 填
1. **Instrumental 打開**（OP、ED 除外）。
2. **Style of Music**：直接貼下表的 Style 欄。
3. **Exclude Styles**：貼共同排除 `vocals, choir lyrics, spoken word, rap, lo-fi, vinyl crackle, fade out, long intro`。
4. **Lyrics 欄**：遊戲配樂不填歌詞，只放結構標記，幫助循環，例如：
   ```
   [Intro: 4 bars]
   [Main Theme A]
   [Main Theme B]
   [Build]
   [Main Theme A]
   [Loop point, no ending]
   ```
5. **每首生成 2～4 版**，挑最適合的上傳。選曲重點：
   - 開頭和結尾的能量差不多，接得起來；
   - 沒有淡出；
   - 沒有突然安靜的段落。
6. **長度**：循環曲 2～3 分鐘；短音樂（stinger）生成後由我剪。
7. **交付**：
   - 下載 WAV（沒有就 MP3 320k），檔名用下表的 ID，例如 `endless_war_bgm_z1-explore.wav`；
   - 放到 `03_endless_war/assets/source/music/`；
   - 每首的 Style、Suno 歌曲網址或 ID，填到本單最後的交付紀錄。
   - 循環點、壓縮和響度由我處理（音訊部收檔）。

## 曲目與提示詞（依遊戲流程順序）

- 「首次出現」是這首曲子在遊戲裡第一次響起的時機。標「共用」的曲子之後會重複使用。
- **專輯曲序**：使用者也要把配樂做成一整張專輯（2026-12-11），「順序」欄就是建議的專輯曲序，照遊戲流程從片頭排到片尾。
  - 上傳 Suno 時，曲名可以用「NN 曲名」，例如「06 末世都市・探索」。
  - 交給遊戲的檔名仍用 ID：`endless_war_bgm_<ID>.wav`。

### 開場
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 1 | op | 第一次啟動遊戲的片頭動畫 | 完整歌曲 | anime opening theme song, J-rock shonen, powerful vocals, guitars and orchestra, bianzhong bells, 168 BPM, uplifting chorus |

### 標題與據點
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 2 | title | 標題畫面 | 2:30 循環 | heroic anime shonen orchestral main theme, bronze bianzhong bells, erhu melody, taiko drums, soaring strings, brass fanfare, magitech synth pad, hopeful but bittersweet, 120 BPM, D minor to F major lift, loopable, steady energy |
| 3 | base | 據點、選單 | 2:30 循環 | calm anime base camp theme, guzheng arpeggios, soft dizi flute, warm strings, light synth pad, quiet hope among ruins, 90 BPM, G major, gentle loopable, no climax |
| 4 | map | 世界地圖選關 | 2:00 循環 | adventurous world map theme, light orchestral, plucked guzheng and pizzicato strings, marching snare, dizi lead, curious and forward-moving, 108 BPM, C major, loopable |
| 5 | briefing | 出擊前簡報 | 1:30 循環 | tense anime briefing underscore, low strings ostinato, ticking percussion, muted bianzhong hits, dark synth drone, suspense without melody, 96 BPM, E minor, loopable, minimal |

### 第一區 1-1 末世都市
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 6 | z1-explore | 探索 | 2:00～3:00 循環 | post-apocalyptic magitech city exploration, melancholic synth arpeggios, distant bianzhong bells, solo erhu, soft electronic beat, neon in ruins, 92 BPM, A minor, loopable, low intensity |
| 7 | z1-combat | 一般戰鬥 | 2:00～3:00 循環 | shonen anime battle theme, driving rock drums, distorted bass, fast strings ostinato, erhu lead, bronze bell accents, urban magitech, 150 BPM, A minor, loopable, high energy no breakdown |
| 8 | rest | 休息站、祝福房（之後每關共用） | 1:30 循環 | serene mystic shrine ambience, glassy bells, slow erhu, airy pads, spirit blessing feeling, 70 BPM, A major, loopable, very calm |
| 9 | boss-intro | 首領登場（之後每場首領共用） | 0:06 | boss appearance sting, gong crash, brass rise, taiko hit, 6 seconds |
| 10 | b0-miniboss | 1-1 首領：小型巨獸 | 2:00～3:00 循環 | first boss anime battle, pounding drums, brass alarm motif, growling low synth, short urgent loop, 146 BPM, A minor, loopable |
| 11 | win | 勝利（之後共用） | 0:08 | short anime victory fanfare, brass and bianzhong hit, taiko roll, triumphant ending chord, 8 seconds |
| 12 | lose | 失敗（之後共用） | 0:08 | short anime defeat sting, low erhu descending, soft strings, somber ending chord, 8 seconds |
| 13 | result | 結算畫面（之後共用） | 1:00 循環 | upbeat anime results screen, bright brass, guzheng runs, light drums, satisfying, 116 BPM, F major, loopable |

### 第一區 1-2 反應爐街區
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 14 | elite | 第一次遇到獵獸部隊菁英（之後共用） | 2:00～3:00 循環 | rival duel anime theme, sharp strings, snare rolls, electric guitar riff, military brass, 152 BPM, G minor, loopable |
| 15 | b1-zhuyan | 1-2 首領：朱厭 | 2:00～3:00 循環 | primal ape beast boss, tribal war drums, roaring brass, erhu screams, red alarm feeling, 150 BPM, D minor, loopable, no breakdown |
| 16 | s-humanity | 第一次喚醒巨獸人性（之後每區首領戰後共用） | 1:30～2:30，不用循環 | emotional anime awakening scene, solo erhu and piano, gentle strings swell, tears and relief, 72 BPM, A major |

### 第二區 沉沒港區、深海神殿
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 17 | z2-explore | 探索 | 2:00～3:00 循環 | underwater sunken temple exploration, deep ambient pads, slow guzheng, whale-like low strings, water echo bells, mysterious, 80 BPM, D minor, loopable |
| 18 | z2-combat | 一般戰鬥 | 2:00～3:00 循環 | aquatic anime battle theme, surging strings, taiko and tom grooves, dizi lead, rippling synth arps, tidal power, 144 BPM, D minor, loopable, high energy |
| 19 | s-bond | 海瀾入隊、小隊羈絆 | 1:30～2:30，不用循環 | warm friendship anime scene, acoustic guitar, guzheng, light strings, hopeful, 88 BPM, G major |
| 20 | b2-xiangliu | 2-2 首領：相柳 | 2:00～3:00 循環 | nine-headed serpent boss, sinister low strings, venomous synth swells, deep taiko, twisting guzheng runs, 140 BPM, C# minor, loopable |

### 第三區 雷暴浮城、雷神塔
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 21 | z3-explore | 探索 | 2:00～3:00 循環 | floating storm city exploration, electric synth pulses, thunder-like timpani rolls, high strings tremolo, sky wind, tense wonder, 100 BPM, B minor, loopable |
| 22 | z3-combat | 一般戰鬥 | 2:00～3:00 循環 | lightning shonen battle theme, aggressive electronic orchestral, fast hi-hats, crackling synth bass, brass stabs, erhu shredding lead, 160 BPM, B minor, loopable, intense |
| 23 | b3-kui | 3-2 首領：夔 | 2:00～3:00 循環 | tragic thunder beast boss, heroic orchestra with sorrowful erhu lead, massive timpani like thunder, bianzhong motif of a lost friend, 154 BPM, B minor, loopable |

### 第四區 荒原礦場、地心熔爐
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 24 | z4-explore | 探索 | 2:00～3:00 循環 | wasteland mine and forge exploration, heavy low drums, metallic percussion, dusty dizi, industrial drones, grim and hot, 88 BPM, C minor, loopable |
| 25 | z4-combat | 一般戰鬥 | 2:00～3:00 循環 | furnace anime battle theme, war drums, heavy guitars, forging anvil hits, brass roars, molten intensity, 148 BPM, C minor, loopable, high energy |
| 26 | b4-paoxiao | 4-2 首領：狍鴞 | 2:00～3:00 循環 | gluttonous beast boss, heavy industrial percussion, grinding bass, menacing brass, 148 BPM, C minor, loopable |

### 第五區 崑崙核心、天地之間
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 27 | z5-explore | 探索 | 2:00～3:00 循環 | celestial Kunlun core exploration, ethereal choir pads without words, crystal bells, slow guzheng, day-night shifting harmony, sacred and vast, 84 BPM, E major/E minor, loopable |
| 28 | z5-combat | 一般戰鬥 | 2:00～3:00 循環 | final zone epic anime battle, full orchestra and rock band, bianzhong motif, erhu and dizi duet lead, heroic and desperate, 156 BPM, E minor, loopable |
| 29 | s-sacrifice | 白崇的犧牲 | 1:30～2:30，不用循環 | heartbreaking sacrifice scene, slow strings, erhu lament, low choir pad without words, 60 BPM, B minor |
| 30 | b5-zhulong | 5-2 首領：燭龍 | 2:00～3:00 循環 | celestial dragon boss, epic orchestra and wordless choir, day-night key shifts, bianzhong and gong crashes, awe and dread, 138 BPM, E minor, loopable |

### 隱藏章 鏡淵
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 31 | z6-explore | 探索 | 用新作原曲，不生成 | mirror abyss hidden chapter, reversed bell echoes, ancient bronze bells, eerie bowed metal, deep void drones, dreamlike and unsettling, 72 BPM, F# minor, loopable（改用原曲，不生成） |
| 32 | s-reveal | 真相揭露、鎮壓 | 用新作原曲，不生成 | mysterious revelation underscore, low drones, sparse bells, unsettling harmony, 64 BPM, D minor（改用原曲，不生成） |
| 33 | z6-combat | 一般戰鬥 | 2:00～3:00 循環 | divine mirror battle, ritual bianzhong patterns, dark orchestral, glitchy reversed synths, war taiko, sacred terror, 152 BPM, F# minor, loopable |
| 34 | b6-dijiang | 最終首領：帝江 | 用新作原曲，不生成 | final god boss, ritual bronze bells, chaotic orchestral, distorted synth choir without words, divine overwhelming, 160 BPM, F# minor, loopable（改用原曲，不生成） |

### 結局
| 順序 | ID | 首次出現 | 長度／循環 | Style of Music |
|---|---|---|---|---|
| 35 | ed | 片尾 | 完整歌曲 | anime ending ballad, emotional vocals, piano and strings, erhu solo, hopeful farewell, 82 BPM |

## OP、ED 歌詞（中央草稿，使用者 2026-12-11 要求代寫）
- 兩首都是華語演唱，關掉 Instrumental，把下面的歌詞整段貼進 Lyrics 欄。
- Style 加上 `Mandarin vocals`。
- 歌詞依 STORY 寫：覺醒、巨獸原本是人、喚醒人性、人獸神歸一、白崇的犧牲；沒有劇透司鏡＝帝江。
- 想改哪一句直接說。

### OP《焚天之翼》
Style：`anime opening theme song, J-rock shonen, powerful male Mandarin vocals, distorted guitars and orchestra, bianzhong bells, erhu riff, 168 BPM, uplifting explosive chorus`

```
[Intro: bianzhong bells, guitar riff]

[Verse 1]
崩落的高架 還亮著半盞燈
雨把整座城 洗成灰色的夢
耳機裡的心跳 越來越大聲
有什麼在胸口 燒得發疼

[Pre-Chorus]
別說這是終點
別說牠們只是怪物
我聽見咆哮的最深處
有人在喊 回家的路

[Chorus]
展開吧 焚天之翼
把黑夜燒出一道裂隙
就算世界 只剩廢墟
我也要握緊 你的手臂
衝破吧 無盡之戰
讓失落的名字 再被呼喚
人與獸與神 終將歸一
這一次 我不會再放棄

[Verse 2]
雷光在顫抖 你說你還撐得住
潮水淹過了 我們走過的路
每一聲嘶吼 都曾經是誰的歌
我不會忘記 你原本的輪廓

[Pre-Chorus]
別說來不及
別讓恐懼替我選擇
就算火會燒傷我自己
也要照亮 你回來的路

[Chorus]
展開吧 焚天之翼
把黑夜燒出一道裂隙
就算世界 只剩廢墟
我也要握緊 你的手臂
衝破吧 無盡之戰
讓失落的名字 再被呼喚
人與獸與神 終將歸一
這一次 我不會再放棄

[Bridge]
青銅的鐘聲 從遠古傳來
一足的火鶴 在我血裡醒來
如果代價 是燃盡自己
那就讓我 成為你的光

[Final Chorus]
展開吧 焚天之翼
燒穿命運寫好的結局
我們的名字 刻在天際
永遠不會 被誰抹去
衝破吧 無盡之戰
直到最後一盞燈 也不熄滅
人與獸與神 終將歸一
這一次 我們一起回家

[Outro: guitar and bells, big ending]
```

### ED《燈火》
Style：`anime ending ballad, gentle female Mandarin vocals, piano and strings, erhu solo, warm hopeful farewell, 82 BPM`

```
[Intro: piano]

[Verse 1]
戰火停下的清晨
城市還在慢慢醒來
斷掉的橋邊 有人點起了燈
像你曾經 為我留的那一盞

[Chorus]
燈火啊 請替我記得
那些來不及說的話
有人走進光裡 再也沒回頭
卻讓我們 學會了出發
燈火啊 一盞接著一盞
把回家的路 照亮吧

[Verse 2]
你說巨獸也會哭
只是沒有人聽得懂
現在我聽見了 那一聲聲呼喚
原來都是 想被擁抱的溫柔

[Chorus]
燈火啊 請替我記得
那些來不及說的話
有人走進光裡 再也沒回頭
卻讓我們 學會了出發
燈火啊 一盞接著一盞
把回家的路 照亮吧

[Bridge: erhu solo]
人與獸與神 並肩坐在黃昏下
風把名字 一個一個送回家

[Final Chorus]
燈火啊 不會再熄滅
因為我們 還在這裡
謝謝你 把最後的光留給我們
我會帶著它 繼續走下去

[Outro: piano, soft ending]
```

## 封面
每首的封面另由 GPT 製作，見 [AR-047](2026-12-11_endless-war_music-covers.md)。

## 優先順序
1. 第一批（切片要用）：`title`、`base`、`briefing`、`z1-explore`、`z1-combat`、`b0-miniboss`、`elite`、`b1-zhuyan`、`boss-intro`、`win`、`lose`、`rest`。
2. 第二批：其他區和其他首領。
3. 第三批：劇情氛圍、OP、ED；巨獸決戰等玩法定案。

## 檢查方式（Claude 收檔後執行）
量響度、峰值、長度，找循環點並檢查接縫。不合格的會寫明原因，請你重新生成。最後由你實際聽過驗收。

## 交付紀錄
（使用者填寫：ID、Suno 網址或 ID、使用的 Style、選第幾版）
