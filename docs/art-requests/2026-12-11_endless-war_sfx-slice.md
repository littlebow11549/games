# AR-048 無盡之戰：切片 1-1、1-2 音效

- 狀態：**54／54 項原檔已交付待音訊部檢查**。保留歷史原檔；本批新增 36 變體，另交 6 個回修替代變體。尚未全數接入遊戲。
- 發單部門：音訊部（模塊 11），由中央登錄
- 需求對象：**GPT**（使用者 2026-12-11 改派；原本由使用者以 ComfyUI 製作，該做法保留為下方參考）
- 付費：不得自行使用付費服務或儲值；需要付費時先回報，由中央請使用者同意
- 對應表：`03_endless_war/data/audio-catalog.json`（ID 與本單一致，`tools/tests/audio-catalog.test.mjs` 會核對）
- 範圍：切片 1-1（中央車站與站前廣場）、1-2（反應爐街區）會出聲的事件，共 54 條。背景音樂另見 AR-045（Suno），本單不含音樂與循環曲，也不重做 AR-045 的 boss-intro 短曲。

## 給 GPT 的製作說明（2026-12-11 改派）
- 聲音來源只能是以下三種，每個檔都要寫明來源：
  1. 自己生成：可商用授權的音效模型（例如 Stable Audio Open 1.0、ElevenLabs Sound Effects 等），附模型名、提示詞、seed（有的話）與授權連結。
  2. 自己合成或錄製加工：附製作說明。
  3. CC0／公有領域素材庫（Kenney、OpenGameArt 的 CC0、Freesound 的 CC0）：附原始網址、作者、授權。CC-BY 只有在附完整署名時才可用；CC-BY-NC、CC-BY-ND、無授權說明者一律不可用。
- **禁止**：從任何現有商業遊戲、動畫、影視擷取或改作（包括 Seal Online 等），也不收「來源不明」的檔。本作公開發布，版權不清的聲音不收。
- 規格照下方「共同規格」與每列的長度、LUFS、prompt；ComfyUI 專用的工作流 JSON 改為「生成紀錄」：每個檔的來源、模型或網址、提示詞、seed、授權，寫進 `03_endless_war/assets/source/sfx/endless_war_ar048_sources.csv`。
- 可分批交，建議先交 P1（攻擊、命中、受擊、預警、介面確認）。每批更新本單底部的交付紀錄並登錄 README 狀態。
- 交付後由中央與音訊部量測峰值、響度、頭尾延遲並試聽，再接入遊戲。

## 共同規格
| 項目 | 規格 |
|---|---|
| 交付路徑 | `03_endless_war/assets/source/sfx/` |
| 檔名 | `endless_war_<ID>_v01.wav`；多變體依序 `_v02`、`_v03`…（ID 見下表，例如 `endless_war_sfx_wy_atk_v01.wav`） |
| 格式 | WAV 無損，24-bit（16-bit 也收）。取樣率 44.1k 或 48k 都可，不要自行升頻；單聲道即可，環境循環要立體聲 |
| 峰值 | 真峰值 ≤ -1 dBFS（音訊部收檔後量測；超標就退回 `_v2`，不硬改） |
| 響度 | 見下表「LUFS」欄與分層。收檔後由音訊部量測整合響度，容許 ±2 LU；你不需要自己調，但生成時不要有削波 |
| 頭尾 | 起頭 ≤ 10 ms 就要有聲音（回饋延遲），尾巴自然衰減到靜音，不要殘留底噪 |
| 循環 | 只有 3 條環境（`sfx_amb_*`）要循環：20 秒，首尾可無縫接；ComfyUI 無法保證接縫時，請在 DAW 做 2 秒交叉淡化，並交付未處理原檔 |
| 隨附檔 | 每批附 ComfyUI 工作流 JSON（`source/sfx/workflows/`）與每個檔的 seed、模型名、步數、CFG，寫成同名 `.json` 或一份 `seeds.csv`；音訊部收件時抄進 `records/` |
| 授權 | 附模型授權連結與「可商用」的證明；模型若限制商用，請先回報，不要生成 |

## ComfyUI 建議
- 模型：Stable Audio Open 1.0（ComfyUI 官方 Stable Audio 範例工作流：載入 `stable-audio-open-1.0.safetensors` 與 T5 文字編碼器，`EmptyLatentAudio` 設秒數，`KSampler`，`VAEDecodeAudio`，`SaveAudio`）。適合 0.2～47 秒的音效與環境音。
- 參數起點：steps 100、cfg 7、sampler `dpmpp_3m_sde_gpu`、scheduler `exponential`、秒數 = 下表「長度」再多 0.5 秒（剪尾用）。
- 備案：ACE-Step 或 MMAudio（若你已裝）；效果不好時請在回報註明換了哪個模型，seed 一併交。
- 做法：先用變體 1 試聽挑 seed，滿意再出其他變體；不滿意的檔不用交。每個 ID 的 prompt 直接貼到正向提示詞；負向提示詞 = 「通用負向」+ 該列的「額外負向」。
- 通用負向：`music, melody, vocals, speech, singing, noise floor, hiss, clipping, distortion artifacts, low quality, muffled, long reverb tail`
- 重要：工作流 JSON 與 seed 要一起交，否則之後想補同一組聲音（例如補 `_v04`）無法重現。

## 響度分層（LUFS，數字越大越響）
| 分層 | 目標 LUFS | 用途 |
|---|---|---|
| critical | -14 | 關鍵回饋（受傷、預警、大招、首領大技、破防） |
| reward | -15 | 獎勵與重點回饋（祝福、通關、暴擊） |
| skill | -16 | 技能、敵人攻擊、重擊 |
| normal | -18 | 一般攻擊、受擊、拾取小物 |
| ui | -20 | 介面 |
| ambient | -30 | 環境循環（必須明顯低於所有事件音） |

同播上限與優先級由程式使用：優先級 1 最高（永不被擠掉），4 最低；同一 ID 同時播放超過上限時，丟掉最舊的那個。批次 A = 切片必要、先生；批次 B = 加分，可後補。

## 配音與擬聲字的決定
- 擬聲字（轟、鏘、砰…）是畫面上的字，不配人聲：三語介面下人聲會與字不同步，也會和招式音效、Suno 配樂搶頻段。改用一條 `sfx_pres_ono_accent`（短促破風聲），程式依擬聲字 ID 調音高（見 `audio-catalog.json` 的 `onomatopoeiaAccent`），讓每個字有各自的音色而不用多生成。
- 喊招字卡（招式名）只配 `sfx_pres_cutin_in` 進場音，不配招式名配音。配音等劇情與語言定案後另開需求單。
- 隊員受傷、敵人與首領的吼聲都是非語言音效，不算配音。

## 音效需求列表


### 介面

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_ui_tap` | 按鈕點選、選單移動；ui 按鈕 click/移動焦點 | 4 | 2 | -20 | 0.15 | 否 | 2 | B | short soft digital interface tick, clean glassy click, sci-fi menu button, dry, subtle | long tail, beep melody |
| `sfx_ui_start` | 開始遊戲；title-start click | 2 | 1 | -15 | 0.78 | 否 | 1 | A | single bronze snap and flame ignition, resonant G and D shimmer into the opening, no percussion | long reverb, melody, drums |
| `sfx_ui_confirm` | 確認、出擊、選角；ui 確認/出擊/選角 | 3 | 1 | -20 | 0.5 | 否 | 1 | A | two-note rising sci-fi confirm chime with a faint bronze bell overtone, clean, short | long reverb, melody, drums |
| `sfx_ui_clear` | 通關結算；關卡完成事件 | 1 | 1 | -15 | 3.0 | 否 | 1 | A | short heroic victory stinger sound effect, bronze bianzhong bell strikes with a rising synth swell and a soft taiko hit, resolves cleanly in 3 seconds | full song, vocals, long melody |

### 隊員・衛焰

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_wy_atk` | 火拳連擊第 1、2 拳；普攻 hit 1/2 觸發時 | 3 | 3 | -18 | 0.5 | 否 | 3 | A | fast fiery punch whoosh with soft fist impact and a small burning crackle, martial arts game attack, dry and tight | explosion, voice, long tail |

### 隊員

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_wy_flamedash` | 爆炎衝刺；技能 weiyan_flamedash 施放 | 2 | 2 | -16 | 0.9 | 否 | 2 | A | explosive fire dash: sharp ignition whoosh racing forward then a burst of flame at the end, punchy | voice, music, long reverb |
| `sfx_wy_featherkick` | 焰羽迴踢；技能 weiyan_featherkick 施放 | 2 | 2 | -16 | 0.9 | 否 | 2 | A | spinning flaming kick, circular whoosh with feathery fire flutter and a crisp impact at the end | voice, music |
| `sfx_wy_ult` | 畢方焚天（大招）；大招 weiyan_ult 起跳到砸地（cutIn 結束後播） | 1 | 1 | -14 | 2.5 | 否 | 2 | A | giant firebird leaps and slams the ground: rising flame roar, brief silence, then a massive fiery ground impact with burning debris, cinematic | music, voice, speech, bird chirping |
| `sfx_st_chain` | 連鎖閃電；技能 shenting_chain 施放 | 2 | 2 | -16 | 1.0 | 否 | 2 | A | chain lightning arcing between targets: crackling electric zaps jumping repeatedly, ending in a thunder pop | voice, music, sustained hum |
| `sfx_st_stomp` | 夔足雷踏；技能 shenting_stomp 施放 | 2 | 2 | -16 | 1.0 | 否 | 2 | A | thunder stomp: heavy foot slam on the ground with a shockwave of lightning, deep thud and electric crack | voice, music |
| `sfx_st_ult` | 雷霆萬鈞（大招）；大招 shenting_ult | 1 | 1 | -14 | 2.5 | 否 | 2 | A | massive thunderclap ultimate: building electric charge, then a huge lightning strike with deep thunder boom and rolling rumble, cinematic | music, voice, rain |
| `sfx_bz_healzone` | 治療區・淨化；技能 baizhi_healzone 施放 | 2 | 1 | -16 | 1.5 | 否 | 2 | A | healing zone cast: warm magical shimmer with soft chimes and a gentle purifying whoosh, comforting | voice, music, melody, harsh |
| `sfx_bz_foxorbs` | 狐火散華；技能 baizhi_foxorbs 施放 | 2 | 2 | -16 | 1.0 | 否 | 2 | A | burst of many small fox fire orbs scattering outwards: rapid airy ignition pops and light whooshes | voice, music, big explosion |
| `sfx_bz_ult` | 九尾天狐（大招）；大招 baizhi_ult | 1 | 1 | -14 | 2.5 | 否 | 2 | A | nine-tailed fox ultimate: mystical rising chime shimmer, ethereal swell, then a bright radiant burst of spirit fire, cinematic | music, voice, singing |
| `sfx_hero_atk_heavy` | 第三擊重拳與一般重擊（共用）；heavy:true 的 hit；以及落地技（tagIn）著地 | 2 | 2 | -16 | 0.6 | 否 | 3 | A | fast martial arts finisher, close whip crack and tearing rush of air, dry transient without a drum or sub boom | voice, music, long reverb |
| `sfx_hero_dodge` | 閃避／焰步／雷閃／狐影（共用，程式依角色調音高）；dodge 觸發 | 2 | 2 | -18 | 0.35 | 否 | 3 | A | quick dash evade whoosh, airy short swish with a light cloth rustle, dry | voice, music, impact |
| `sfx_hero_hurt` | 隊員受傷；隊員被擊中 | 1 | 2 | -14 | 0.6 | 否 | 6 | A | six wordless, unvoiced short breaths and gasps from the two existing story breath masters, shared across languages | drum, thud, music, words, long tail |

### 隊員・沈霆

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_st_atk` | 雷槍突刺；普攻 hit 觸發時 | 3 | 3 | -18 | 0.5 | 否 | 3 | A | electric spear thrust: sharp whoosh with a crackling lightning snap on impact, tight and dry | voice, music, long tail |

### 隊員・白芷

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_bz_atk` | 遠程狐火；普攻發射 | 3 | 3 | -18 | 0.5 | 否 | 3 | A | small spirit fox fireball shot: soft magical whoosh with airy flame flutter, light and quick | voice, music, explosion |

### 喊招與衝擊格

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_pres_cutin_in` | 喊招字卡進場；cutIn 開始（Presentation.cutIn） | 1 | 1 | -14 | 0.7 | 否 | 2 | A | manga cut-in card slam: fast rising whoosh into a sharp paper snap and a low thud with a bronze bell hit, short and dramatic | voice, music, long tail |
| `sfx_pres_impact_heavy` | 衝擊格重擊 accent；impact()，category heavy/crit/summon/kaijuThrow/buildingCollapse | 2 | 2 | -16 | 0.5 | 否 | 3 | A | short blade-like shock of air, layered with a dry shell fracture, no percussion or bass boom | voice, music, long reverb |
| `sfx_pres_impact_invert` | 黑白反轉格／破防／首領階段轉換；impact({invert:true})、guardBreak、bossPhase；反轉被限流略過時仍播 | 1 | 1 | -14 | 0.8 | 否 | 2 | A | black and white inversion flash: reverse suck-in then a glassy crack with metal clang and a sub drop, sharp and dramatic | voice, music, melody |
| `sfx_pres_crit` | 暴擊；systemic.crit | 2 | 2 | -15 | 0.3 | 否 | 2 | B | sharp split and crystalline spray of tiny fragments, no drums or ringing chime | voice, music, long tail |
| `sfx_pres_ono_accent` | 擬聲字出現的強調音（程式依擬聲字調音高，不配人聲）；onomatopoeia() 顯示時 | 3 | 2 | -18 | 0.25 | 否 | 4 | B | short airy swish for a manga sound word, no tonal percussion or mallet | voice, speech, music, long tail |

### 敵人

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_foe_hit` | 敵人受擊（共用，含 enemy03 噬群幼獸咬擊）；敵人受傷 | 3 | 4 | -18 | 0.3 | 否 | 4 | A | short dry contact snap with granular shell fracture, no low thud or drum | voice, music, metal, long tail |
| `sfx_foe_die` | 小怪倒下；敵人死亡 | 2 | 2 | -18 | 0.8 | 否 | 3 | A | small mutated creature death: a short shriek cut off, body bursting into shimmering energy particles, quick | music, long tail, human voice |
| `sfx_tell_warn` | 敵人預警（攻擊前搖提示，所有 telegraph 共用）；telegraph 出現（tell.* / cue.* 前搖） | 1 | 2 | -14 | 0.35 | 否 | 1 | A | short clear danger warning blip, two sharp electronic pings, readable and urgent, not musical | melody, music, long tail, soft |
| `sfx_foe_e01_charge` | enemy01 異化衝撞獸：衝撞；enemy01_charge 前搖 | 2 | 2 | -16 | 0.9 | 否 | 3 | A | mutated beast growl then fast charging rush, low guttural snarl into a rapid stomping dash | music, human voice, long tail |
| `sfx_foe_e02_spit` | enemy02 腐蝕吐息獸：吐息；enemy02_spit | 2 | 2 | -16 | 0.8 | 否 | 3 | A | corrosive spit: wet gurgle then a hissing acid spray with sizzle | music, human voice, explosion |
| `sfx_foe_e04_fuse` | enemy04 爆核獸：引信；enemy04_burst 前搖 | 2 | 2 | -16 | 1.0 | 否 | 2 | B | unstable core fuse: rapidly accelerating beeping and sizzling hiss building tension, ends right before a blast | melody, explosion, music |
| `sfx_foe_e04_pop` | enemy04 爆核獸：爆炸；enemy04_deathburst | 2 | 2 | -14 | 0.9 | 否 | 2 | A | compact core explosion: bright pop and boom with a quick shockwave and crackling sparks, no long tail | music, voice, long reverb |
| `sfx_foe_e05_screech` | enemy05 異化翼獸：俯衝；enemy05_dive | 2 | 2 | -16 | 0.8 | 否 | 2 | B | mutated winged beast screech followed by a fast diving whoosh, shrill and sharp | music, human voice, bird song |
| `sfx_foe_e06_roar` | enemy06 鎧殼巨獸：低吼重砸、橫掃；enemy06_slam / enemy06_sweep | 2 | 2 | -16 | 1.0 | 否 | 3 | A | armored brute low roar and heavy grunt, deep chest rumble with a ground slam thud | music, human voice, high pitch |
| `sfx_foe_e07_rifle` | enemy07 獵獸部隊士兵：槍擊與手榴彈拔插銷；enemy07_burst / enemy07_grenade | 2 | 3 | -16 | 1.0 | 否 | 3 | A | sci-fi rifle charge-up whine then a sharp energy bolt shot, with a small metallic pin pull click at the start | music, human voice, realistic gunfire |
| `sfx_foe_e08_elite` | elite08 天狗：逆行留痕；elite08_rewindtrail | 2 | 1 | -16 | 1.4 | 否 | 2 | A | elite hunter time rewind trail: reversed whoosh with a ghostly bell echo and a sharp sweep, eerie | music, human voice, melody |

### 首領

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_boss_roar_low` | 小型巨獸：低吼（重砸、衝撞、獸核共鳴的前搖；首領階段轉換）；mini_slam/mini_charge/mini_brood 前搖；bossPhase | 1 | 1 | -14 | 1.4 | 否 | 2 | A | giant armored beast deep menacing roar, low rumbling growl with chest resonance, powerful | music, human voice, high pitch |
| `sfx_boss_grunt` | 首領吼聲：喘息低哼（小型巨獸橫掃、朱厭重砸與三連砸前搖）；mini_sweep/zhuyan_slam/zhuyan_triple 前搖 | 2 | 1 | -16 | 0.7 | 否 | 3 | A | large beast effort grunt, short heavy exhale with a gravelly growl, powerful ape-like | music, human voice, speech |
| `sfx_boss_zy_roar` | 朱厭：短吼（衝撞前搖）；橫掃喘息用 boss_grunt 升調；zhuyan_charge 前搖；zhuyan_sweep 前搖 | 1 | 1 | -14 | 1.0 | 否 | 2 | A | giant ape beast short aggressive roar, raw and savage, with a heavy breath at the end | music, human voice, lion roar |
| `sfx_boss_zy_drum` | 朱厭：戰鼓「見則大兵」；zhuyan_drum 前搖與施放 | 1 | 1 | -14 | 3.0 | 否 | 2 | A | giant ritual war drum barrage: deep slow powerful taiko hits accelerating into a rolling thunderous pounding, ominous | melody, music, cymbals, vocals |
| `sfx_boss_slam_hit` | 首領重砸落地（小型巨獸／朱厭共用）；mini_slam / zhuyan_slam / zhuyan_triple 命中時 | 1 | 2 | -14 | 1.2 | 否 | 3 | A | giant beast fists slamming the ground: massive deep impact with debris and cracking concrete, sub boom, short tail | music, voice, explosion fire |
| `sfx_boss_sweep` | 首領橫掃（共用）；mini_sweep / zhuyan_sweep 命中 | 2 | 1 | -16 | 0.8 | 否 | 2 | B | giant arm sweep: heavy low whoosh with air pressure and a meaty impact at the end | music, voice, sparkle |
| `sfx_boss_charge` | 首領衝撞（共用）；mini_charge / zhuyan_charge 奔跑與撞柱 | 1 | 1 | -14 | 1.5 | 否 | 2 | A | huge beast charging: accelerating heavy ground-shaking footsteps then a crashing pillar impact with falling rubble | music, voice, horse |
| `sfx_boss_brood` | 小型巨獸：獸核共鳴（大技）；mini_brood 施放 | 1 | 1 | -14 | 2.0 | 否 | 2 | A | resonating beast core pulse: deep sub throb with crystalline shimmer, rising then a heavy shockwave whump, ominous | music, melody, human voice |
| `sfx_boss_hurt` | 首領受傷／僵直（共用，程式依首領調音高）；破防 stagger；階段轉換受創 | 2 | 1 | -16 | 0.9 | 否 | 3 | B | giant beast pain grunt, short heavy groan with a body impact thud, powerful | music, human voice, speech |
| `sfx_boss_die` | 首領倒下（共用）；首領 hp 歸零 | 1 | 1 | -14 | 3.5 | 否 | 2 | A | giant beast death: pained roar fading into a long groan, then a heavy collapse with rumbling ground and crystalline core cracking | music, human voice, speech, long silence |

### 巢核

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_nestcore_hatch` | 巢核孵化（每 5 秒）；prop_nestcore spawner 生成 enemy03 | 3 | 2 | -18 | 0.7 | 否 | 2 | B | organic egg pulse and wet squelch, small creatures hatching, slimy and quick | music, human voice, explosion |
| `sfx_nestcore_break` | 巢核被破壞；prop_nestcore hp 歸零 | 1 | 1 | -14 | 2.0 | 否 | 2 | A | organic crystalline core shatter: wet burst and glassy crack, energy release and fading squelch | music, human voice, fire |

### 環境

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_amb_neon_hum` | 1-1 霓虹電流嗡鳴（循環）；進入 1-1 戰鬥場景起循環 | 4 | 1 | -30 | 20.0 | 是 | 1 | B | distant neon sign electric buzz and faint transformer hum, ruined city, subtle low level, steady, seamless loop | music, melody, voice, sudden loud events |
| `sfx_amb_rain` | 1-1 能量雨（循環）；進入 1-1 起循環 | 4 | 1 | -30 | 20.0 | 是 | 1 | A | energy rain falling on a concrete station dome and puddles, steady, with tiny electric sizzle, seamless loop | music, thunder, voice, sudden loud events |
| `sfx_amb_steam` | 1-2 蒸汽與反應爐低鳴（循環）；進入 1-2 起循環 | 4 | 1 | -30 | 20.0 | 是 | 1 | A | constant low-pressure steam hiss from pipes with a faint deep reactor drone, industrial, steady, seamless loop | music, melody, voice, sudden loud events |
| `sfx_env_vent_burst` | 1-2 洩壓閥噴發；洩壓閥／蒸汽噴口週期噴發 | 2 | 3 | -16 | 2.0 | 否 | 3 | A | pressure release valve steam burst: metal clank and rumble then a sharp loud steam hiss that fades, industrial | music, voice, explosion |

### 拾取與探索

| ID | 事件／程式呼叫 | 優先級 | 同播上限 | LUFS | 長度（秒） | 循環 | 變體數 | 批次 | 正向 prompt | 額外負向 |
|---|---|---|---|---|---|---|---|---|---|---|
| `sfx_pickup_shard` | 拾取碎片；撿取 shard | 3 | 4 | -18 | 0.5 | 否 | 2 | A | crystal shard pickup: bright glassy chime with a short sparkle, quick and satisfying | voice, music, long tail |
| `sfx_pickup_blessing` | 獲得祝福；選定祝福 | 1 | 1 | -15 | 1.5 | 否 | 2 | A | blessing gained: warm radiant bell shimmer with a rising airy sparkle, sacred and reassuring, no choir | voice, music, melody, choir |
| `sfx_pickup_key` | 拾取鑰匙；撿取 key_item | 2 | 1 | -15 | 0.7 | 否 | 1 | A | key item pickup: metallic jingle with a bright bell ping, clear and rewarding, short | voice, music, long tail |
| `sfx_door_open` | 鑰匙開門；持鑰匙開啟鎖門 | 2 | 1 | -16 | 1.5 | 否 | 2 | A | sci-fi door unlock: metal latch clunk, electric release, then a heavy sliding open with a soft hydraulic hiss | voice, music, alarm |

## 收件檢查（音訊部）
- 逐項核對檔名、長度（±20%）、取樣率、真峰值 ≤ -1 dBFS、整合響度落在分層 ±2 LU、環境循環接縫無爆音。
- 不符的 ID 開 `_v2` 退回，不自行硬改頂替。
- 檔案到齊前，遊戲對應的音效 ID 靜音（等待外部交付），不影響切片進行。
- 實聽由使用者在最後驗收；量測通過不等於聽感通過。

## 交付紀錄｜2026-12-11：舊庫第一批

- 38 個事件、85 個 WAV 變體。使用《勇氣超人》舊庫的原創 DSP 母帶重剪、分層與調整；沒有取用商業遊戲音檔，未使用付費服務。
- 44.1 kHz／16-bit／mono。逐檔複測取樣率、聲長、真峰值、整合響度與起音。含不足 410 ms 檔案的量測方式，見交接。
- [來源與量測](../../03_endless_war/assets/source/sfx/endless_war_ar048_sources.csv) · [54 項配對；含 16 項缺件](../../03_endless_war/assets/records/endless_war_ar048_reuse_coverage.csv) · [聽感覆核與接線交接](../handoffs/2026-12-11-endless-war-ar048-sfx-reuse.md)。
- 未輸出或替換 runtime OGG，未修改 catalog 和遊戲觸發行為。音訊部試聽／遊戲接線待辦。

## 音訊部收檔檢查（2026-12-11）
36 個事件、79 個變體已接入遊戲（轉為執行用 MP3）。以下不合格，請重做為 `_v2`：
1. `sfx_tell_warn`（關鍵預警）v01：-17.0 LUFS，分層應為 -14。**優先**，目前遊戲沒有預警音。
2. `sfx_bz_atk` v01～v03：-19.7～-20.0 LUFS，分層應為 -18。
3. `sfx_hero_dodge` v02、v03：-19.8、-20.4 LUFS，分層應為 -18（v01 已接入）。
另外仍缺 16 項（見 coverage 清單）。巨獸決戰（KAIJU_BATTLE.md）的音效之後另行追加。


## 交付紀錄｜2026-12-11：缺件與回修一起送驗

- 新增 16 項／36 變體：5 種敵人起攻音、5 組首領聲（吼聲、受擊、死亡等）、巢核孵化、3 條環境循環、洩壓閥、滑門。
- 回修 6 變體：預警 v02、白芷攻擊 v04–06、閃避 v04–05；舊原檔未覆蓋。閃避 v01 保留。
- 42 檔逐一查核 WAV 長度、聲道、44.1 kHz／16-bit、真峰值 ≤ −1 dBTP、指定響度 ±2 LU、非循環音起音 ≤ 10 ms 及 SHA256；3 條循環 WAV 另核對了 PCM 首尾樣本。
- [來源與重現](../../03_endless_war/assets/source/sfx/ar048-candidate-qa/README.md) · [逐檔來源／量測](../../03_endless_war/assets/source/sfx/endless_war_ar048_sources.csv)。
- 只提交候選原檔；未改 runtime、正式版、混音或遊戲程式。待中央／音訊部逐一驗收後採用。

### 20261212f6 受擊與死亡音效回修

i6 受擊改為無台詞呼吸，沿用遊戲呼吸原檔。以下為舊受擊音與怪物音的來源紀錄。首發三人各兩聲，另交小怪三聲與首領兩聲。主檔為 assets/source/sfx/endless_war_〈ID〉_vNN.wav，實機為 assets/runtime/audio/sfx/〈ID〉_vNN.mp3。各檔來源均為 OpenGameArt [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，未使用付費服務。時間點單位為秒。

| ID 與版本 | 來源、作者 | 擷取起點與處理 |
| --- | --- | --- |
| hero_breath v01–06 | story_breath_m、story_breath_f | i6 現役，製法見 assets/records/maze-breaths.sh。下列 v04–09 舊人聲已停用。 |
| sfx_hero_hurt v04 | [qubodup](https://opengameart.org/content/15-vocal-male-strainhurtpainjump-sounds) sls.mp3 | 1.47，衛焰 1.135 倍速 |
| sfx_hero_hurt v05 | [EZduzziteh](https://opengameart.org/content/hurt-sound-effects) hurt_01.mp3 | 0，衛焰 1.19 倍速 |
| sfx_hero_hurt v06、07 | [thebardofblasphemy](https://opengameart.org/content/grunts-male-death-and-pain) death pain grunts.wav | 6.91、29.84，沈霆 1.12、1.16 倍速 |
| sfx_hero_hurt v08、09 | [Nocturnal_Vanguard／AuraVoice](https://opengameart.org/content/female-hurt-grunts-groans) female_hurt_grunts_groans_1.ogg | 3.70、2.09，白芷 1.08、1.15 倍速 |
| sfx_foe_die v04～06 | [thebardofblasphemy](https://opengameart.org/content/grunts-male-death-and-pain) death pain grunts.wav | 27.56、8.33、31.46，三層降調、顫音、帶通濾波和合成碎光尾音 |
| sfx_boss_die v03、04 | [thebardofblasphemy](https://opengameart.org/content/grunts-male-death-and-pain) death pain grunts.wav | 10.00、20.32，三層變速獸吼、低頻崩落、晶體泛音與延遲 |

音效手工裁剪、高通、淡出與限峰，合成噪音亂數種子 61212。單聲道 PCM16 WAV 44.1 kHz、MP3 96 kbps。FFmpeg 量測交付 MP3，受擊 −14.02～−13.96 LUFS、小怪 −18.02～−17.94 LUFS、首領 −14.26～−14.01 LUFS，最高真峰 −1.81 dBTP，起音 0.5～3.2 ms。實機以事件 ID 及 voiceSets 選取，禁用舊鼓聲與電子音。54 項中 37 項已接，17 項仍列等待外部交付。

### 20261212f6 開始遊戲、命中與碎玉聲

- 新增開始遊戲確認音，主清單共 55 項，38 項已接，17 項待交付。另在 duelSfx 新增專用碎玉聲 v02～04。原創正弦泛音、濾波噪聲與短包絡合成，種子 100。起始確認音 −17.98 LUFS，碎玉 −21.04～−20.92 LUFS，最高真峰 −7.4 dBTP。
- 16 個變體替換重拳、衝擊格、暴擊、擬聲字和一般受擊。沿用專案內勇氣超人的 brave_guy_sfx13～17 打擊和揮擊錄音，混合破風及碎裂瞬態，種子 22。擬聲字只用濾波氣流，混音音量 45%。MP3 最高真峰 −1.67 dBTP，最慢起音 1.6 ms。朱厭劇情戰鼓保留。
- PCM16 WAV 單聲道 44.1 kHz 母檔放 assets/source/sfx，96 kbps MP3 放 assets/runtime/audio/sfx。每組 measured 記首檔 LUFS、全組最高真峰與最慢起音。淘汰 MP3 移到 assets/_alternate。
